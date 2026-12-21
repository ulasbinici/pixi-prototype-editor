import type { Scene, Item } from "./model";
export const uid = () => crypto.randomUUID();
export const blank = (): Scene => ({
  version: 1,
  name: "Untitled",
  width: 1280,
  height: 720,
  background: "#10132f",
  assets: [],
  items: [],
  clips: [],
});
export function sprite(
  asset: string,
  name: string,
  x: number,
  y: number,
): Item {
  return {
    id: uid(),
    asset,
    name,
    x,
    y,
    scale: 1,
    rotation: 0,
    alpha: 1,
    anchorX: 0.5,
    anchorY: 0.5,
    tint: "#ffffff",
    blend: "normal",
    visible: true,
    locked: false,
  };
}
