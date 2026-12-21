import { Application, Texture } from "pixi.js";
import { player, check, type Scene } from "./runtime";
import { unzipSync, zipSync, strToU8, strFromU8 } from "fflate";

export const app = new Application();
export const sources = new Map<string, string>();
const textures = new Map<string, Texture>();
let view: ReturnType<typeof player> | undefined;
export async function register(id: string, src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  sources.set(id, src);
  textures.set(id, Texture.from(img));
  return img;
}
export function refresh(s: Scene) {
  view?.destroy();
  app.renderer.resize(s.width, s.height);
  app.renderer.background.color = s.background;
  view = player(s, textures);
  app.stage.addChild(view.container);
}
export function render(time: number) {
  if (!view) return;
  view.seek(time);
  app.render();
}
export function hit(s: Scene, x: number, y: number) {
  return [...s.items].reverse().find((i) => {
    if (!i.visible || i.locked) return false;
    const a = (i.rotation * Math.PI) / 180,
      dx = x - i.x,
      dy = y - i.y;
    const t = textures.get(i.asset)!;
    const u =
      (dx * Math.cos(a) + dy * Math.sin(a)) / i.scale / t.width + i.anchorX;
    const v =
      (dy * Math.cos(a) - dx * Math.sin(a)) / i.scale / t.height + i.anchorY;
    return u >= 0 && u <= 1 && v >= 0 && v <= 1;
  });
}
export function dimensions(id: string) {
  const t = textures.get(id)!;
  return [t.width, t.height];
}
export function download(s: Scene, zip: boolean) {
  check(s);
  const json = JSON.stringify(s, null, 2);
  const files: Record<string, Uint8Array> = { "scene.json": strToU8(json) };
  if (zip)
    for (const a of s.assets) {
      const src = sources.get(a.id);
      if (!src) throw Error("Missing " + a.name);
      files[a.path] = Uint8Array.from(atob(src.split(",")[1]), (ch) =>
        ch.charCodeAt(0),
      );
    }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    zip
      ? new Blob([new Uint8Array(zipSync(files, { level: 0 }))])
      : new Blob([json], { type: "application/json" }),
  );
  link.download = zip ? s.name + ".zip" : "scene.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
export function readFile(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error("File read failed"));
    reader.readAsDataURL(file);
  });
}
export async function openProject(file: File) {
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  const s: Scene = JSON.parse(strFromU8(files["scene.json"]));
  check(s);
  const replacements = new Map<string, string>();
  for (const a of s.assets) {
    if (!files[a.path]) throw Error("Missing " + a.path);
    const key = crypto.randomUUID();
    const type = a.path.toLowerCase().endsWith(".png")
      ? "image/png"
      : "image/webp";
    await register(
      key,
      await readFile(new Blob([new Uint8Array(files[a.path])], { type })),
    );
    replacements.set(a.id, key);
    a.id = key;
  }
  for (const i of s.items) i.asset = replacements.get(i.asset)!;
  return s;
}
export function prune(keep: Set<string>) {
  for (const [id, t] of textures)
    if (!keep.has(id)) {
      t.destroy(true);
      textures.delete(id);
      sources.delete(id);
    }
}
