import type { Asset, Region, Playback } from "../scene/model";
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
