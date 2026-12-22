import type { Scene } from "@orbit/core";

export function fitScale(s: Scene, vw: number, vh: number) {
  return Math.max(0.01, Math.min((vw - 70) / s.width, (vh - 70) / s.height));
}

export function focusBounds(
  s: Scene,
  vw: number,
  vh: number,
  b: { x: number; y: number; width: number; height: number },
) {
  const scale = fitScale(s, vw, vh);
  const zoom = Math.max(
    0.001,
    Math.min(
      6,
      (Math.min(vw / Math.max(1, b.width), vh / Math.max(1, b.height)) * 0.65) /
        scale,
    ),
  );
  const z = scale * zoom;
  return { zoom, px: (s.width / 2 - b.x) * z, py: (s.height / 2 - b.y) * z };
}

export function sceneFrame(
  s: Scene,
  vw: number,
  vh: number,
  z: number,
  px: number,
  py: number,
  clip: boolean,
) {
  return clip
    ? { clip, width: s.width, height: s.height, x: 0, y: 0, scale: 1 }
    : {
        clip,
        width: Math.max(1, vw),
        height: Math.max(1, vh),
        x: (vw - s.width * z) / 2 + px,
        y: (vh - s.height * z) / 2 + py,
        scale: z,
      };
}
export function encompass(
  boxes: { left: number; top: number; right: number; bottom: number }[],
) {
  const l = Math.min(...boxes.map((b) => b.left)),
    r = Math.max(...boxes.map((b) => b.right)),
    t = Math.min(...boxes.map((b) => b.top)),
    b = Math.max(...boxes.map((b) => b.bottom));
  return { x: (l + r) / 2, y: (t + b) / 2, width: r - l, height: b - t };
}
