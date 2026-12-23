import { upgradeNative } from "../components/native";
import { record, syncPackage, type PackageData } from "./dependencies";
import { parseModules, activeModules, type ModuleId } from "./modules";
import type { Scene } from "../scene/model";
import { check } from "../scene/validate";
import { resolveSheets } from "./resources";
export type Files = Record<string, Uint8Array>;
const orbitManifest = /^[\w.-]+\.project\.orbit$/i;
const orbitScene = /^scenes\/(?:[\w-]+\/)*[\w.-]+\.scene\.orbit$/i;
export function manifestName(names: Iterable<string>) {
  const found = Array.from(names).filter((name) => orbitManifest.test(name));
  if (found.length > 1)
    throw Error("Choose a folder containing only one .project.orbit file");
  return found[0] ?? "project.json";
}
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
      (!orbitManifest.test(path) &&
        !orbitScene.test(path) &&
        !/^(?:package\.json|project\.json|scripts\/(?:[A-Za-z_]\w*\/)*[A-Za-z_]\w*\.ts|(?:scenes\/\d+\/)?(?:scene\.json|(?:audio|assets|fonts|spine)\/(?:[\w-]+\/)*[\w .-]+\.(?:png|webp|json|atlas|skel|wav|ogg|mp3|aac|m4a|flac|fnt|woff2?|ttf|otf)))$/i.test(
          path,
        ))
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
  name = "project.json",
  allowMissingMedia = false,
) {
  if (name !== "project.json" && !orbitManifest.test(name))
    throw Error("Invalid project file");
  const manifest = await read(name);
  const data = JSON.parse(decode(manifest));
  const { files } = data;
  const { sceneFiles } = parseProjectManifest(data);
  if (
    !Array.isArray(files) ||
    !(sceneFiles ?? ["scene.json"]).every((path) => files.includes(path))
  )
    throw Error("Project manifest is missing scene files");
  const paths = [...files, ...extra.filter((p) => !files.includes(p))];
  validateProjectPaths([name, ...paths]);
  const snapshot: Files = { [name]: manifest };
  const bytes = await Promise.all(
    paths.map(async (path) => {
      try {
        return await read(path);
      } catch (error) {
        if (
          allowMissingMedia &&
          error instanceof Error &&
          error.name === "NotFoundError" &&
          /^(?:scenes\/\d+\/)?(?:assets|audio|fonts|spine)\//.test(path)
        )
          return;
        throw error;
      }
    }),
  );
  bytes.forEach((value, i) => {
    if (value) snapshot[paths[i]] = value;
  });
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
  folder: boolean | { name: string; paths: string[] } = false,
  enabled: ModuleId[] = [],
  packageJson?: PackageData,
) {
  if (!Number.isInteger(active) || !scenes[active])
    throw Error("Invalid active scene");
  const root = folder ? 0 : active;
  const named = typeof folder === "object" ? folder : undefined;
  const files: Files = named ? {} : encodeScene(scenes[root]);
  for (const [name, code] of Object.entries(scripts))
    files["scripts/" + name] = encode(code);
  scenes.forEach((doc, index) => {
    if (!named && index === root) return;
    for (const [path, bytes] of Object.entries(encodeScene(doc))) {
      const target = named
        ? path === "scene.json"
          ? named.paths[index]
          : path
        : `scenes/${index}/${path}`;
      const existing = files[target];
      if (
        existing &&
        (existing.length !== bytes.length ||
          !existing.every((byte, i) => bytes[i] === byte))
      )
        throw Error("Conflicting project files: " + target);
      files[target] = bytes;
    }
  });
  const modules = activeModules(scenes, enabled);
  if (folder || scenes.length > 1 || modules.length || packageJson) {
    files["package.json"] = encode(
      JSON.stringify(syncPackage(packageJson, modules), null, 2) + "\n",
    );
  }
  if (files["package.json"])
    files[named?.name ?? "project.json"] = encode(
      JSON.stringify(
        {
          version: 1,
          modules,
          enabled,
          active,
          count: scenes.length,
          root,
          scenes: named?.paths,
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
  const sceneFiles = (data as { scenes?: string[] }).scenes;
  if (sceneFiles !== undefined) {
    if (
      !Array.isArray(sceneFiles) ||
      sceneFiles.length !== count ||
      sceneFiles.some((p) => typeof p !== "string" || !orbitScene.test(p))
    )
      throw Error("Invalid scene paths");
    validateProjectPaths(sceneFiles);
  }
  const meta = data as { modules?: unknown; enabled?: unknown };
  const modules = parseModules(meta.modules);
  const enabled = parseModules(meta.enabled ?? modules);
  return { version, active, count, root, sceneFiles, modules, enabled };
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
  const name = manifestName(Object.keys(files));
  const { active, count, root, sceneFiles, enabled } = parseProjectManifest(
    files[name]
      ? JSON.parse(decode(files[name]))
      : { version: 1, active: 0, count: 1 },
  );
  if (count > Object.keys(files).length) throw Error("Missing scene files");
  const scenes: Scene[] = [];
  for (let i = 0; i < count; i++) {
    const prefix = sceneFiles ? "" : sceneDirectory(i, root);
    const read = (path: string) => files[prefix + path];
    const doc = await readSceneData(read, sceneFiles?.[i]);
    await hydrate?.(doc, read);
    check(doc);
    upgradeNative(doc);
    scenes.push(doc);
  }
  const scripts: Record<string, string> = {};
  for (const [path, bytes] of Object.entries(files)) {
    if (/^scripts\/(?:[A-Za-z_]\w*\/)*[A-Za-z_]\w*\.ts$/.test(path))
      scripts[path.slice(8)] = decode(bytes);
  }
  return {
    scenes,
    active,
    scripts,
    sceneFiles,
    enabled,
    packageJson: files["package.json"]
      ? record(JSON.parse(decode(files["package.json"])))
      : undefined,
    modules: activeModules(scenes, enabled),
  };
}
async function readSceneData(
  read: (path: string) => Uint8Array,
  path = "scene.json",
) {
  const s: Scene = JSON.parse(decode(read(path)));
  await resolveSheets(s, async (path) => {
    if (!read(path)) throw Error("Missing " + path);
    return decode(read(path));
  });
  return s;
}
