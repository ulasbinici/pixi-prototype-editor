import type { Files, Scene } from "@orbit/core";
export type Settings = {
  title: string;
  splash: string;
  resolution: number;
  scale: "contain" | "cover";
  trim: boolean;
};
export const defaults: Settings = {
  title: "",
  splash: "",
  resolution: 1,
  scale: "contain",
  trim: false,
};
export function inspectMedia(scene: Scene) {
  const { assets, ...rest } = scene;
  const references = new Set<string>();
  JSON.stringify(rest, (_, value) => {
    if (typeof value === "string") references.add(value);
    return value;
  });
  const scripted = scene.items.some((i) =>
    i.components?.some((c) => c.enabled),
  );
  const unused = assets.filter((a) => !references.has(a.id));
  return { unused, scripted };
}
export function buildScene(scene: Scene, settings: Settings) {
  const { unused, scripted } = inspectMedia(scene);
  if (scripted || !settings.trim) return scene;
  return { ...scene, assets: scene.assets.filter((a) => !unused.includes(a)) };
}
export async function webFiles(
  files: Files,
  config: { modules: string[] },
  base: URL,
) {
  const out: Files = {};
  async function read(path: string) {
    const res = await fetch(new URL(path, base));
    if (!res.ok) throw Error("Player file unavailable: " + path);
    return res;
  }
  const inventory: Record<string, string> = await (
    await read("inventory.json")
  ).json();
  if (!inventory["index.html"]) throw Error("Invalid player inventory");
  await Promise.all(
    Object.entries(inventory).map(async ([path, kind]) => {
      if (kind !== "base" && !config.modules.includes(kind)) return;
      if (!/^(index\.html|assets\/[\w.-]+)$/.test(path))
        throw Error("Invalid player path");
      out[path] = new Uint8Array(await (await read(path)).arrayBuffer());
    }),
  );
  for (const [path, data] of Object.entries(files))
    out["project/" + path] = data;
  out["game.json"] = new TextEncoder().encode(JSON.stringify(config));
  return out;
}
