import type { Scene } from "./model";
import { check, resolveSheets } from "./scene";
export type Files = Record<string, Uint8Array>;
const decoder = new TextDecoder();
const encoder = new TextEncoder();
const encode = (data: string) => encoder.encode(data);
function decode(bytes: Uint8Array) {
  if (!bytes) throw Error("Missing project data");
  return decoder.decode(bytes);
}
export function validateProjectPaths(paths: string[]) {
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
  const { files } = JSON.parse(decode(manifest));
  if (!Array.isArray(files) || !files.includes("scene.json"))
    throw Error("Open a project folder containing project.json and scene.json");
  const paths = [...files, ...extra.filter((p) => !files.includes(p))];
  validateProjectPaths(["project.json", ...paths]);
  const snapshot: Files = { "project.json": manifest };
  const bytes = await Promise.all(paths.map(read));
  paths.forEach((path, i) => (snapshot[path] = bytes[i]));
  return snapshot;
}

export function serializeScene(s: Scene) {
  check(s);
  const assets = s.assets.map(({ frames, animations, ...asset }) =>
    frames
      ? { ...asset, path: asset.path.replace(/\.(png|webp)$/i, ".json") }
      : asset,
  );
  if (new Set(assets.map((a) => a.path)).size !== assets.length)
    throw Error("Duplicate asset path");
  const json = JSON.stringify(
    { ...s, assets, sounds: s.sounds?.map(({ regions, ...asset }) => asset) },
    null,
    2,
  );
  return { json, assets };
}
export function buildProjectFiles(
  encodeScene: (s: Scene) => Files,
  scenes: Scene[],
  active: number,
  scripts: Record<string, string>,
  folder = false,
) {
  if (!Number.isInteger(active) || !scenes[active])
    throw Error("Invalid active scene");
  const root = folder ? 0 : active;
  const files = encodeScene(scenes[root]);
  for (const [name, code] of Object.entries(scripts))
    files["scripts/" + name] = encode(code);
  scenes.forEach((doc, index) => {
    if (index === root) return;
    for (const [path, bytes] of Object.entries(encodeScene(doc)))
      files[`scenes/${index}/${path}`] = bytes;
  });
  if (folder || scenes.length > 1)
    files["project.json"] = encode(
      JSON.stringify(
        {
          version: 1,
          active,
          count: scenes.length,
          root,
          files: Object.keys(files),
        },
        null,
        2,
      ),
    );
  return files;
}
export function parseProjectManifest(data: unknown) {
  if (!data || typeof data !== "object")
    throw Error("Invalid project manifest");
  const {
    version,
    active,
    count,
    root = active,
  } = data as { version: number; active: number; count: number; root?: number };
  if (
    version !== 1 ||
    !Number.isSafeInteger(count) ||
    count < 1 ||
    !Number.isSafeInteger(active) ||
    !Number.isSafeInteger(root) ||
    root < 0 ||
    root >= count ||
    active < 0 ||
    active >= count
  )
    throw Error("Invalid project manifest");
  return { version, active, count, root };
}
function sceneDirectory(index: number, root: number) {
  return index === root ? "" : `scenes/${index}/`;
}
export function scenePath(index: number, root: number) {
  return sceneDirectory(index, root) + "scene.json";
}
export async function readProjectFiles(
  files: Files,
  hydrate?: (scene: Scene, read: (path: string) => Uint8Array) => Promise<void>,
) {
  const { active, count, root } = parseProjectManifest(
    files["project.json"]
      ? JSON.parse(decode(files["project.json"]))
      : { version: 1, active: 0, count: 1 },
  );
  if (count > Object.keys(files).length) throw Error("Missing scene files");
  const scenes: Scene[] = [];
  for (let i = 0; i < count; i++) {
    const prefix = sceneDirectory(i, root);
    const read = (path: string) => files[prefix + path];
    const doc = await readSceneData(read);
    await hydrate?.(doc, read);
    check(doc);
    scenes.push(doc);
  }
  const scripts: Record<string, string> = {};
  for (const [path, bytes] of Object.entries(files)) {
    if (/^scripts\/[A-Za-z_]\w*\.ts$/.test(path))
      scripts[path.slice(8)] = decode(bytes);
  }
  return { scenes, active, scripts };
}
async function readSceneData(read: (path: string) => Uint8Array) {
  const s: Scene = JSON.parse(decode(read("scene.json")));
  await resolveSheets(s, async (path) => {
    if (!read(path)) throw Error("Missing " + path);
    return decode(read(path));
  });
  return s;
}
