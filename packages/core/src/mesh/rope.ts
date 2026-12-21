import type { Item, Scene } from "../scene/model";
export const ropeModes = ["Static", "Follow Path", "Trail", "Reveal"] as const;
export type Rope = {
  source?: string;
  mode: (typeof ropeModes)[number];
  segments: number;
  width: number;
  length: number;
  taper: number;
  textureScale: number;
};
export function defaultRope(): Rope {
  return {
    mode: "Static",
    segments: 120,
    width: 32,
    length: 240,
    taper: 0,
    textureScale: 0,
  };
}
export function validateRope(i: Item, s: Scene) {
  const r = i.rope!;
  if (
    !r ||
    [i.ropeStart, i.ropeEnd, i.ropeProgress].some(
      (n) => n !== undefined && (!Number.isFinite(n) || n < 0 || n > 1),
    ) ||
    i.group ||
    i.shape ||
    i.text !== undefined ||
    i.playback ||
    i.frame ||
    !ropeModes.includes(r.mode) ||
    !Number.isInteger(r.segments) ||
    r.segments < 2 ||
    r.segments > 512 ||
    ![r.width, r.length, r.taper, r.textureScale].every(Number.isFinite) ||
    r.width <= 0 ||
    r.length <= 0 ||
    r.taper < 0 ||
    r.taper > 1 ||
    r.textureScale < 0 ||
    (r.source !== undefined && typeof r.source !== "string") ||
    (i.asset !== "" &&
      !s.assets.some((a) => a.id === i.asset && !a.frames && !a.spine))
  )
    throw Error("Invalid mesh rope");
}
