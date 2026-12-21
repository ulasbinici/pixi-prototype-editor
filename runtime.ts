import { Container, Sprite, Texture } from "pixi.js";
import { gsap } from "gsap";

export type Asset = { id: string; name: string; path: string };
export type Item = {
  keyed?: Field[];
  id: string;
  name: string;
  asset: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  alpha: number;
  anchorX: number;
  anchorY: number;
  tint: string;
  blend: "normal" | "add" | "multiply" | "screen";
  visible: boolean;
  locked: boolean;
};
export type Field = "x" | "y" | "scale" | "rotation" | "alpha";
export type Clip = {
  id: string;
  target: string;
  field: Field;
  to: number;
  start: number;
  duration: number;
  ease: string;
};
export type Scene = {
  version: 1;
  name: string;
  width: number;
  height: number;
  background: string;
  assets: Asset[];
  items: Item[];
  clips: Clip[];
};
export const fields: Field[] = ["x", "y", "scale", "rotation", "alpha"];
export function check(s: Scene) {
  const ids = new Set(s.items.map((i) => i.id));
  if (
    s.version !== 1 ||
    ![s.width, s.height].every(
      (n) => Number.isInteger(n) && n > 0 && n <= 4096,
    ) ||
    ids.size !== s.items.length ||
    new Set(s.assets.map((a) => a.id)).size !== s.assets.length ||
    s.assets.some((a) => !/^assets\/[\w.-]+\.(png|webp)$/i.test(a.path)) ||
    s.items.some(
      (i) =>
        !s.assets.some((a) => a.id === i.asset) ||
        ![i.x, i.y, i.scale, i.rotation, i.alpha, i.anchorX, i.anchorY].every(
          Number.isFinite,
        ),
    ) ||
    s.clips.some(
      (c) =>
        !ids.has(c.target) ||
        !fields.includes(c.field) ||
        ![c.start, c.duration, c.to].every(Number.isFinite) ||
        c.duration <= 0 ||
        c.start < 0,
    )
  )
    throw Error("Invalid scene or unsupported version");
  for (const c of s.clips)
    if (
      s.clips.some(
        (b) =>
          b !== c &&
          c.target === b.target &&
          c.field === b.field &&
          c.start < b.start + b.duration - 1e-7 &&
          b.start < c.start + c.duration - 1e-7,
      )
    )
      throw Error("Clips on the same property cannot overlap");
}
export function pose(p: Sprite, i: Item) {
  p.position.set(i.x, i.y);
  p.scale.set(i.scale);
  p.angle = i.rotation;
  p.alpha = i.alpha;
  p.anchor.set(i.anchorX, i.anchorY);
  p.tint = i.tint;
  p.blendMode = i.blend;
  p.visible = i.visible;
}
export function player(s: Scene, textures: Map<string, Texture>) {
  check(s);
  const container = new Container();
  const sprites = new Map<string, Sprite>();
  const timeline = gsap.timeline({ paused: true });
  const states = new Map<string, Item>();
  for (const i of s.items) {
    const texture = textures.get(i.asset);
    if (!texture) throw Error("Missing texture: " + i.name);
    const p = container.addChild(new Sprite(texture));
    pose(p, i);
    sprites.set(i.id, p);
    states.set(i.id, { ...i });
  }
  for (const c of [...s.clips].sort((a, b) => a.start - b.start)) {
    timeline.to(
      states.get(c.target)!,
      { [c.field]: c.to, duration: c.duration, ease: c.ease },
      c.start,
    );
  }
  function sync() {
    states.forEach((v, id) => pose(sprites.get(id)!, v));
  }
  timeline.eventCallback("onUpdate", sync);
  return {
    container,
    sprites,
    timeline,
    seek(t: number) {
      timeline.time(t);
      sync();
    },
    destroy() {
      timeline.kill();
      container.destroy({ children: true });
    },
  };
}
export async function loadScene(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Cannot load scene");
  const scene: Scene = await response.json();
  check(scene);
  const textures = new Map<string, Texture>();
  await Promise.all(
    scene.assets.map(async (a) => {
      const image = new Image();
      image.src = new URL(a.path, response.url).href;
      await image.decode();
      textures.set(a.id, Texture.from(image));
    }),
  );
  const view = player(scene, textures);
  return {
    ...view,
    scene,
    destroy() {
      view.destroy();
      textures.forEach((t) => t.destroy(true));
    },
  };
}
