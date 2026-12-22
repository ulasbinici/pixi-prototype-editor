import type { Scene } from "../scene/model";
export const catalog = {
  physics: {
    label: "Rapier2D",
    package: "@dimforge/rapier2d-compat",
    version: "0.19.3",
    description: "Rigidbody2D, Collider2D and tile contacts",
  },
  spine: {
    label: "Spine 4.2",
    package: "@esotericsoftware/spine-pixi-v8",
    version: "4.2.121",
    description: "Skeletal animation, skins and tracks",
  },
  audio: {
    label: "Audio",
    package: "@pixi/sound",
    version: "6.2.0",
    description: "Sound clips, sprites and timeline playback",
  },
} as const;
export type ModuleId = keyof typeof catalog;
export const moduleIds = Object.keys(catalog) as ModuleId[];
export function parseModules(input: unknown): ModuleId[] {
  if (input === undefined) return [];
  if (
    !Array.isArray(input) ||
    input.some((k) => typeof k !== "string" || !Object.hasOwn(catalog, k))
  )
    throw Error("Unsupported Orbit module");
  return [...new Set<ModuleId>(input)];
}
export function usesModule(scene: Scene, id: ModuleId) {
  if (id === "physics")
    return scene.items
      .filter((i) =>
        i.nativeComponents?.some(
          (c) =>
            c.enabled &&
            (c.type === "orbit.rigidbody2d" || c.type === "orbit.collider2d"),
        ),
      )
      .map((i) => i.name);
  return id === "spine"
    ? scene.assets.filter((a) => a.spine).map((a) => a.name)
    : (scene.sounds ?? []).map((a) => a.name);
}
export function activeModules(scenes: Scene[], enabled: ModuleId[] = []) {
  return moduleIds.filter(
    (k) => enabled.includes(k) || scenes.some((s) => usesModule(s, k).length),
  );
}
