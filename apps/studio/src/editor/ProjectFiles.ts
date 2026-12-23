import {
  directory,
  filename,
  validDirectory,
  validateProjectPaths,
  type BrowserEntry,
  type Scene,
} from "@orbit/core";
import type { EditorSession } from "./EditorContext.svelte";

export function destination(
  entry: BrowserEntry,
  parent: string,
  name?: string,
) {
  if (
    !validDirectory(parent) ||
    parent.split("/")[0] !== entry.path.split("/")[0]
  )
    throw Error("Choose a folder under " + entry.path.split("/")[0]);
  if (name !== undefined && !/^[\w-]+$/.test(name))
    throw Error("Use letters, numbers, underscores or hyphens.");
  const suffix =
    entry.kind === "Scenes"
      ? ".scene.orbit"
      : entry.kind === "Spine"
        ? ""
        : (filename(entry.path).match(/\.[^.]+$/)?.[0] ?? "");
  const path =
    parent +
    "/" +
    (name === undefined || entry.kind === "Prefabs"
      ? filename(entry.path)
      : name + suffix);
  if (entry.kind !== "Prefabs" && entry.kind !== "Spine")
    validateProjectPaths([path]);
  return path;
}
export function relocate(
  doc: Scene,
  file: BrowserEntry,
  path: string,
  name?: string,
) {
  const parent = directory(path);
  if (file.kind === "Prefabs") {
    const p = doc.prefabs!.find((p) => p.id === file.id)!;
    p.folder = parent;
    if (name) p.items.find((n) => !n.parent)!.name = name;
    return;
  }
  const item = [
    ...doc.assets,
    ...(doc.sounds ?? []),
    ...(doc.fonts ?? []),
  ].find((i) => i.id === file.id)!;
  if (name) item.name = name;
  if ("spine" in item && item.spine) {
    item.path = path + "/" + filename(item.path);
    item.spine.atlas = path + "/" + filename(item.spine.atlas);
  } else {
    item.path = path;
    if ("map" in item && item.map) item.map = path.replace(/\.\w+$/, ".json");
    if ("page" in item && item.page)
      item.page = path.replace(/\.fnt$/i, ".png");
  }
}
export async function duplicateResource(
  editor: EditorSession,
  file: BrowserEntry,
  path: string,
  name: string,
) {
  const scene = editor.s,
    store = editor.services.assets,
    id = crypto.randomUUID();
  const prefab = scene.prefabs?.find((p) => p.id === file.id);
  if (prefab) {
    const copy = structuredClone(prefab);
    copy.id = id;
    copy.items.find((n) => !n.parent)!.name = name;
    editor.update((d) => d.prefabs!.push(copy));
    return;
  }
  const asset = scene.assets.find((a) => a.id === file.id);
  const sound = scene.sounds?.find((a) => a.id === file.id);
  const font = scene.fonts?.find((a) => a.id === file.id);
  if (asset?.spine) {
    const raw = store.rigFiles.get(file.id)!;
    await store.registerRig(
      id,
      name,
      asset.path,
      asset.spine.atlas,
      async (key) =>
        raw[key] ??
        Object.entries(raw).find(([k]) => filename(k) === filename(key))![1],
    );
  } else if (asset) await store.register(id, store.sources.get(file.id)!);
  else if (sound) store.audioBank.set(id, store.audioBank.get(file.id)!);
  else if (font) {
    const bytes = store.fonts.get(file.id)!;
    await store.registerFont({ ...font, id, name }, bytes.bytes, bytes.page);
  }
  if (editor.s !== scene) throw Error("The scene changed during duplication.");
  editor.update((d) => {
    if (asset)
      d.assets.push({ ...structuredClone(asset), id, alias: undefined });
    if (sound)
      d.sounds!.push({ ...structuredClone(sound), id, alias: undefined });
    if (font) d.fonts!.push({ ...structuredClone(font), id, alias: undefined });
    relocate(d, { ...file, id }, path, name);
  });
}
