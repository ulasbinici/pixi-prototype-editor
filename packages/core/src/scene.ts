import type { Scene, Asset, Region, Item, Playback } from "./model";
import { channels } from "./model";
import { modes } from "./playback";
import { checkSounds, parseRegions } from "./audio";
export const safePath = (path: string) =>
  /^spine\/[\w-]+\/[\w .-]+\.(json|skel)$/i.test(path);
export function validateRegions(
  frames: Region[],
  width = Infinity,
  height = Infinity,
) {
  const names = new Set<string>();
  if (!Array.isArray(frames) || !frames.length)
    throw Error("Empty sprite sheet");
  for (const f of frames) {
    if (
      typeof f.name !== "string" ||
      !f.name ||
      names.has(f.name) ||
      ![f.x, f.y, f.w, f.h, f.ox, f.oy, f.width, f.height].every(
        Number.isSafeInteger,
      ) ||
      Math.min(f.x, f.y, f.ox, f.oy) < 0 ||
      Math.min(f.w, f.h) < 1 ||
      f.ox + f.w > f.width ||
      f.oy + f.h > f.height ||
      f.x + (f.rotated ? f.h : f.w) > width ||
      f.y + (f.rotated ? f.w : f.h) > height
    )
      throw Error("Invalid or duplicate atlas frame: " + f.name);
    names.add(f.name);
  }
}
export function playback(name: string): Playback {
  return {
    name,
    fps: 12,
    speed: 1,
    start: 0,
    loop: true,
    autoPlay: true,
    pingPong: false,
    reverse: false,
    initial: 0,
    cues: [],
  };
}
export function validateAnimations(a: Asset) {
  if (a.animations === undefined) return;
  const names = new Set(a.frames?.map((f) => f.name));
  if (
    !a.animations ||
    typeof a.animations !== "object" ||
    Array.isArray(a.animations)
  )
    throw Error("Invalid animations");
  for (const [key, list] of Object.entries(a.animations)) {
    if (
      !key.trim() ||
      !Array.isArray(list) ||
      !list.length ||
      list.some((n) => !names.has(n))
    )
      throw Error("Invalid frame sequence: " + key);
  }
}
export function geometry(i: Item) {
  const w = Math.max(1, i.width ?? 1);
  return [
    w,
    i.shape === "Line"
      ? Math.max(1, i.strokeWidth ?? 1)
      : i.shape === "Circle"
        ? w
        : Math.max(1, i.height ?? 1),
  ];
}
export function tree(s: Scene, collapsed: string[] = [], front = false) {
  const children = new Map<string | undefined, Item[]>();
  for (const i of s.items) {
    if (!children.has(i.parent)) children.set(i.parent, []);
    children.get(i.parent)!.push(i);
  }
  const rows: { item: Item; depth: number }[] = [];
  function visit(parent?: string, depth = 0) {
    const siblings = children.get(parent) ?? [];
    for (const item of front ? [...siblings].reverse() : siblings) {
      rows.push({ item, depth });
      if (item.group && !collapsed.includes(item.id)) visit(item.id, depth + 1);
    }
  }
  visit();
  return rows;
}
export function check(s: Scene) {
  checkSounds(s);
  for (const item of s.items) {
    if (item.components === undefined) continue;
    if (
      !Array.isArray(item.components) ||
      item.components.some(
        (b) =>
          !b ||
          typeof b.script !== "string" ||
          !/^[A-Za-z_]\w*\.ts$/.test(b.script) ||
          typeof b.enabled !== "boolean" ||
          !b.values ||
          typeof b.values !== "object" ||
          Array.isArray(b.values) ||
          Object.values(b.values).some(
            (v) =>
              typeof v !== "string" &&
              typeof v !== "boolean" &&
              !Number.isFinite(v),
          ),
      )
    )
      throw Error("Invalid components on " + item.name);
  }
  for (const a of s.assets) validateAnimations(a);
  for (const i of s.items)
    if (i.playback) {
      const p = i.playback,
        asset = s.assets.find((a) => a.id === i.asset),
        rig = asset?.spine,
        anim = rig?.clips ?? asset?.animations;
      const valid = (name: string) => anim && Object.hasOwn(anim, name);
      if (
        !valid(p.name) ||
        (rig &&
          (!Number.isFinite(p.mix ?? 0) ||
            (p.mix ?? 0) < 0 ||
            !Number.isInteger(p.track ?? 0) ||
            (p.track ?? 0) < 0 ||
            (p.track ?? 0) > 31)) ||
        (p.skin !== undefined && !rig?.skins.includes(p.skin)) ||
        !Number.isFinite(p.fps) ||
        p.fps <= 0 ||
        !Number.isFinite(p.speed) ||
        p.speed <= 0 ||
        !Number.isFinite(p.start) ||
        p.start < 0 ||
        !Number.isInteger(p.initial) ||
        p.initial < 0 ||
        p.cues.some(
          (c, j) =>
            (c.name === undefined &&
              c.speed === undefined &&
              c.skin === undefined &&
              c.frame === undefined) ||
            (c.skin !== undefined && !rig?.skins.includes(c.skin)) ||
            (rig && c.frame !== undefined) ||
            (c.name !== undefined && !valid(c.name)) ||
            (c.mode !== undefined &&
              (!c.name || !Object.hasOwn(modes, c.mode))) ||
            (c.clipSpeed !== undefined &&
              (!c.name || !Number.isFinite(c.clipSpeed) || c.clipSpeed <= 0)) ||
            (c.speed !== undefined &&
              (!Number.isFinite(c.speed) || c.speed <= 0)) ||
            !Number.isFinite(c.time) ||
            c.time < 0 ||
            (j > 0 && p.cues[j - 1].time >= c.time) ||
            (c.frame != null && (!Number.isInteger(c.frame) || c.frame < 0)),
        )
      )
        throw Error("Invalid animated sprite");
    }
  for (const a of s.assets) if (a.frames) validateRegions(a.frames);
  const ids = new Set(s.items.map((i) => i.id));
  const layers = new Set(s.layers?.map((l) => l.id));
  if (
    ids.size !== s.items.length ||
    tree(s).length !== s.items.length ||
    layers.size !== (s.layers?.length ?? 0) ||
    s.items.some(
      (i) => !i.id || (i.layer !== undefined && !layers.has(i.layer)),
    )
  )
    throw Error("Invalid hierarchy or render layer");
  if (
    s.version !== 1 ||
    ![s.width, s.height].every(
      (n) => Number.isInteger(n) && n > 0 && n <= 4096,
    ) ||
    ids.size !== s.items.length ||
    new Set(s.assets.map((a) => a.id)).size !== s.assets.length ||
    s.assets.some((a) =>
      a.spine
        ? !safePath(a.path)
        : !/^assets\/[\w.-]+\.(png|webp)$/i.test(a.path),
    ) ||
    s.items.some(
      (i) =>
        (!i.group &&
          !i.shape &&
          i.text === undefined &&
          !s.assets.some(
            (a) =>
              a.id === i.asset &&
              (!a.spine || !!i.playback) &&
              (a.frames
                ? a.frames.some((f) => f.name === i.frame)
                : i.frame === undefined),
          )) ||
        ![
          i.stretchX ?? 1,
          i.stretchY ?? 1,
          i.skewX ?? 0,
          i.pivotX ?? 0,
          i.pivotY ?? 0,
          i.x,
          i.y,
          i.scale,
          i.rotation,
          i.alpha,
          i.anchorX,
          i.anchorY,
        ].every(Number.isFinite),
    ) ||
    s.clips.some(
      (c) =>
        !ids.has(c.target) ||
        !channels(s.items.find((i) => i.id === c.target)).includes(c.field) ||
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
export function parseFrames(data: { frames: Record<string, any> | any[] }) {
  const frames: Region[] = Object.entries<any>(data.frames).map(([key, v]) => {
    const { x, y, w, h } = v.frame;
    const trim = v.trimmed !== false;
    return {
      name: Array.isArray(data.frames) ? v.filename : key,
      x,
      y,
      w,
      h,
      rotated: !!v.rotated,
      ox: trim ? (v.spriteSourceSize?.x ?? 0) : 0,
      oy: trim ? (v.spriteSourceSize?.y ?? 0) : 0,
      width: trim ? (v.sourceSize?.w ?? w) : w,
      height: trim ? (v.sourceSize?.h ?? h) : h,
    };
  });

  return frames;
}

export function atlasJSON(a: Asset, file: string) {
  const frames = Object.fromEntries(
    a.frames!.map((f) => [
      f.name,
      {
        frame: { x: f.x, y: f.y, w: f.w, h: f.h },
        rotated: f.rotated,
        trimmed: f.width !== f.w || f.height !== f.h,
        spriteSourceSize: { x: f.ox, y: f.oy, w: f.w, h: f.h },
        sourceSize: { w: f.width, h: f.height },
      },
    ]),
  );

  return JSON.stringify(
    { frames, animations: a.animations, meta: { image: file, scale: "1" } },
    null,
    2,
  );
}

// Resolve external sheets before validation. Legacy v1 scenes already contain frames.
export async function resolveSheets(
  scene: Scene,
  read: (path: string) => Promise<string>,
) {
  await Promise.all(
    scene.assets.map(async (a) => {
      if (!/^assets\/[\w.-]+\.json$/i.test(a.path)) return;
      const sheet = JSON.parse(await read(a.path));
      const file = sheet.meta?.image;
      if (
        typeof file !== "string" ||
        !/^([\w.-]+)\.(png|webp)$/i.test(file) ||
        !sheet.frames
      )
        throw Error("Invalid atlas: " + a.path);
      a.frames = parseFrames(sheet);
      a.animations = sheet.animations;
      a.path = "assets/" + file;
    }),
  );
  for (const a of scene.sounds ?? []) {
    if (a.map && !/^audio\/[\w-]+\.json$/.test(a.map))
      throw Error("Invalid audio map path");
    a.regions = parseRegions(
      a.map ? new TextEncoder().encode(await read(a.map)) : undefined,
      a.duration,
    );
  }
  check(scene);
}
