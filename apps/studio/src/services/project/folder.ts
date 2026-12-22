import {
  manifestName,
  validateProjectPaths,
  loadFolderFiles,
  type Files,
} from "@orbit/core";

type Directory = FileSystemDirectoryHandle & {
  values(): AsyncIterable<FileSystemHandle>;
};
export type Folder = { handle: Directory; snapshot: Files };
export const folderPicker = (
  window as Window & {
    showDirectoryPicker?: (options: {
      mode: "read" | "readwrite";
    }) => Promise<Directory>;
  }
).showDirectoryPicker?.bind(window);

async function fileAt(
  root: FileSystemDirectoryHandle,
  path: string,
  create = false,
) {
  const parts = path.split("/");
  const file = parts.pop()!;
  for (const dir of parts)
    root = await root.getDirectoryHandle(dir, { create });
  return root.getFileHandle(file, { create });
}
async function bytes(file: FileSystemFileHandle) {
  return new Uint8Array(await (await file.getFile()).arrayBuffer());
}
export async function openFolder(handle: Directory): Promise<Folder> {
  const names: string[] = [];
  for await (const f of handle.values())
    if (f.kind === "file") names.push(f.name);
  const scripts: string[] = names.includes("package.json")
    ? ["package.json"]
    : [];
  try {
    const dir = (await handle.getDirectoryHandle("scripts")) as Directory;
    for await (const f of dir.values())
      if (f.kind === "file" && /^[A-Za-z_]\w*\.ts$/.test(f.name))
        scripts.push("scripts/" + f.name);
  } catch (e) {
    if (!(e instanceof DOMException && e.name === "NotFoundError")) throw e;
  }
  const snapshot = await loadFolderFiles(
    async (path) => bytes(await fileAt(handle, path)),
    scripts,
    manifestName(names),
  );
  return { handle, snapshot };
}
function same(a: Uint8Array, b?: Uint8Array) {
  return !!b && a.length === b.length && a.every((byte, i) => byte === b[i]);
}

export async function writeFolder(folder: Folder, files: Files) {
  const { handle, snapshot } = folder;
  const name = manifestName(Object.keys(files));
  const paths = Object.keys(files).filter((path) => path !== name);
  paths.push(name);
  validateProjectPaths(paths);
  if (!Object.keys(snapshot).length) {
    for await (const _ of handle.values())
      throw Error("Save As needs an empty folder. Choose a new folder.");
  }
  const changed: string[] = [];
  // Check all targets before starting writes. Never delete unrelated or obsolete files.
  for (const path of paths) {
    let disk: Uint8Array | undefined;
    try {
      disk = await bytes(await fileAt(handle, path));
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "NotFoundError")) throw e;
    }
    if (same(files[path], disk)) continue;
    if (disk ? !same(disk, snapshot[path]) : !!snapshot[path])
      throw Error(
        "Changed outside Orbit: " + path + ". Reopen or save to a new folder.",
      );
    changed.push(path);
  }
  for (const path of changed) {
    const file = await fileAt(handle, path, true);
    const writable = await file.createWritable();
    try {
      await writable.write(new Uint8Array(files[path]));
      await writable.close();
      snapshot[path] = files[path];
    } catch (e) {
      await writable.abort().catch(() => {});
      throw e;
    }
  }
  return changed.length;
}
