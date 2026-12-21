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
    0.1,
    Math.min(
      6,
      (Math.min(vw / Math.max(1, b.width), vh / Math.max(1, b.height)) * 0.65) /
        scale,
    ),
  );
  const z = scale * zoom;
  return { zoom, px: (s.width / 2 - b.x) * z, py: (s.height / 2 - b.y) * z };
}
