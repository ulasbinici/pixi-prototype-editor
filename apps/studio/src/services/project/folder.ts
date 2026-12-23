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
    async function scan(parent: Directory, prefix: string) {
      for await (const f of parent.values()) {
        if (f.kind === "file" && /^[A-Za-z_]\w*\.ts$/.test(f.name))
          scripts.push(prefix + f.name);
        if (f.kind === "directory" && /^[A-Za-z_]\w*$/.test(f.name))
          await scan(f as Directory, prefix + f.name + "/");
      }
    }
    await scan(dir, "scripts/");
  } catch (e) {
    if (!(e instanceof DOMException && e.name === "NotFoundError")) throw e;
  }
  const snapshot = await loadFolderFiles(
    async (path) => bytes(await fileAt(handle, path)),
    scripts,
    manifestName(names),
    true,
  );
  return { handle, snapshot };
}
function same(a: Uint8Array, b?: Uint8Array) {
  return !!b && a.length === b.length && a.every((byte, i) => byte === b[i]);
}

export async function writeFolder(
  folder: Folder,
  files: Files,
  retired: string[] = [],
) {
  const { handle, snapshot } = folder;
  const name = manifestName(Object.keys(files));
  const paths = Object.keys(files).filter((path) => path !== name);
  paths.push(name);
  validateProjectPaths(paths);
  if (!Object.keys(snapshot).length) {
    for await (const _ of handle.values())
      throw Error("Save As needs an empty folder. Choose a new folder.");
  }
  validateProjectPaths(retired);
  async function checkRetired(path: string) {
    if (
      !/^(scripts|assets|audio|fonts|spine|scenes)\//.test(path) ||
      !snapshot[path] ||
      Object.hasOwn(files, path) ||
      !same(await bytes(await fileAt(handle, path)), snapshot[path])
    )
      throw Error("Changed outside Orbit: " + path);
  }
  for (const path of retired) await checkRetired(path);
  const changed: string[] = [];
  // Check all targets before starting writes. Only explicitly retired managed files may be removed.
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
  for (const path of retired) {
    await checkRetired(path);
    const parts = path.split("/");
    const file = parts.pop()!;
    let parent: FileSystemDirectoryHandle = handle;
    for (const dir of parts) parent = await parent.getDirectoryHandle(dir);
    await parent.removeEntry(file);
    delete snapshot[path];
  }
  return changed.length + retired.length;
}
