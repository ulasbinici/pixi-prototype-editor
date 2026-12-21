import { strFromU8 } from "fflate";

type Files = Record<string, Uint8Array>;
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

function validate(paths: string[]) {
  const seen = new Set<string>();
  for (const path of paths) {
    if (
      typeof path !== "string" ||
      !/^(?:project\.json|scripts\/[A-Za-z_]\w*\.ts|(?:scenes\/\d+\/)?(?:scene\.json|(?:audio|assets|fonts|spine)\/(?:[\w-]+\/)?[\w .-]+\.(?:png|webp|json|atlas|skel|wav|ogg|mp3|aac|m4a|flac|fnt|woff2?|ttf|otf)))$/i.test(
        path,
      )
    )
      throw Error("Unsupported project path: " + path);
    if (seen.has(path.toLowerCase()))
      throw Error("Duplicate project path: " + path);
    seen.add(path.toLowerCase());
  }
}

export async function loadFolderFiles(
  read: (path: string) => Promise<Uint8Array>,
  extra: string[] = [],
) {
  const manifest = await read("project.json");
  const { files } = JSON.parse(strFromU8(manifest));
  if (!Array.isArray(files) || !files.includes("scene.json"))
    throw Error("Open a project folder containing project.json and scene.json");
  const paths = [...files, ...extra.filter((p) => !files.includes(p))];
  validate(["project.json", ...paths]);
  const snapshot: Files = { "project.json": manifest };
  const bytes = await Promise.all(paths.map(read));
  paths.forEach((path, i) => (snapshot[path] = bytes[i]));
  return snapshot;
}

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
  const scripts: string[] = [];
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
  );
  return { handle, snapshot };
}
function same(a: Uint8Array, b?: Uint8Array) {
  return !!b && a.length === b.length && a.every((byte, i) => byte === b[i]);
}

export async function writeFolder(folder: Folder, files: Files) {
  const { handle, snapshot } = folder;
  const paths = Object.keys(files).filter((path) => path !== "project.json");
  paths.push("project.json");
  validate(paths);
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
