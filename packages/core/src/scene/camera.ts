import type { Scene } from "./model";
export type Camera2D = {
  x: number;
  y: number;
  zoom: number;
  target?: string;
  offsetX: number;
  offsetY: number;
  bounds?: { x: number; y: number; width: number; height: number };
};
export function createCamera(scene: Scene): Camera2D {
  return {
    x: scene.width / 2,
    y: scene.height / 2,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  };
}
export function validateCamera(s: Scene) {
  const c = s.camera;
  if (c === undefined) return;
  if (
    !c ||
    ![c.x, c.y, c.zoom, c.offsetX, c.offsetY].every(Number.isFinite) ||
    c.zoom < 0.1 ||
    c.zoom > 10 ||
    (c.target !== undefined && !s.items.some((i) => i.id === c.target)) ||
    (c.bounds !== undefined &&
      (!c.bounds ||
        ![c.bounds.x, c.bounds.y, c.bounds.width, c.bounds.height].every(
          Number.isFinite,
        ) ||
        c.bounds.width <= 0 ||
        c.bounds.height <= 0))
  )
    throw Error("Invalid camera settings");
}
function limit(center: number, start: number, size: number, view: number) {
  return view >= size
    ? start + size / 2
    : Math.min(start + size - view / 2, Math.max(start + view / 2, center));
}
export function cameraPose(s: Scene, target?: { x: number; y: number }) {
  const c = s.camera;
  if (!c) return { x: 0, y: 0, zoom: 1 };
  const { zoom, bounds: b } = c;
  let x = target ? target.x + c.offsetX : c.x,
    y = target ? target.y + c.offsetY : c.y;
  if (b) {
    x = limit(x, b.x, b.width, s.width / zoom);
    y = limit(y, b.y, b.height, s.height / zoom);
  }
  return { x: s.width / 2 - x * zoom, y: s.height / 2 - y * zoom, zoom };
}
