import { sprite } from "./factory";
import type { Item, Scene, Asset, Region } from "./model";
export const collisionKinds = [
  "Solid",
  "One-way",
  "Hazard",
  "Trigger",
] as const;
export type CollisionKind = (typeof collisionKinds)[number];
/** Row-major cells store stable atlas frame names or grid indices. Null is empty. */
export type Tilemap = {
  collisions?: (CollisionKind | null)[];
  parallaxX?: number;
  parallaxY?: number;
  columns: number;
  rows: number;
  /** Cell width in pixels. Older maps also use this as their height. */
  size: number;
  height?: number;
  across: number;
  down: number;
  cells: (string | null)[];
};
export function validTileDimensions(m: Omit<Tilemap, "cells">) {
  return (
    [
      m.columns,
      m.rows,
      m.size,
      m.height === undefined ? m.size : m.height,
      m.across,
      m.down,
    ].every((n) => Number.isInteger(n) && n >= 1 && n <= 1024) &&
    m.columns * m.rows <= 65536 &&
    m.across * m.down <= 4096
  );
}
export function createTilemap(scene: Scene, asset: Asset, size = 32): Item {
  const columns = Math.min(128, Math.ceil(scene.width / size)),
    rows = Math.min(128, Math.ceil(scene.height / size));
  return {
    ...sprite(asset.id, "Tilemap", 0, 0),
    anchorX: 0,
    anchorY: 0,
    tilemap: {
      columns,
      rows,
      size,
      across: 1,
      down: 1,
      cells: Array(columns * rows).fill(null),
    },
  };
}
export function validateTilemap(i: Item, s: Scene) {
  const m = i.tilemap,
    a = s.assets.find((a) => a.id === i.asset);
  if (
    !m ||
    !a ||
    a.spine ||
    i.frame !== undefined ||
    i.group ||
    i.text !== undefined ||
    i.playback ||
    i.shape ||
    i.rope ||
    [m.parallaxX, m.parallaxY].some(
      (v) => v !== undefined && (!Number.isFinite(v) || v < 0 || v > 4),
    ) ||
    !validTileDimensions(m) ||
    !Array.isArray(m.cells) ||
    m.cells.length !== m.columns * m.rows
  )
    throw Error("Invalid tilemap dimensions or source");
  if (
    m.collisions !== undefined &&
    (!Array.isArray(m.collisions) ||
      m.collisions.length !== m.cells.length ||
      m.collisions.some((v) => v !== null && !collisionKinds.includes(v)))
  )
    throw Error("Invalid tile collisions");
  const names = a.frames && new Set(a.frames.map((f) => f.name));
  for (const v of m.cells)
    if (
      v !== null &&
      (typeof v !== "string" ||
        !(names
          ? names.has(v)
          : /^(0|[1-9]\d*)$/.test(v) && Number(v) < m.across * m.down))
    )
      throw Error("Unknown tile frame");
}
export function tileRegions(
  a: Asset,
  m: Tilemap,
  width: number,
  height: number,
): Region[] {
  if (a.frames) return a.frames;
  if (
    !Number.isInteger(m.across) ||
    !Number.isInteger(m.down) ||
    m.across <= 0 ||
    m.down <= 0 ||
    m.across * m.down > 4096
  )
    throw Error("Invalid tileset grid");
  const w = width / m.across,
    h = height / m.down;
  if (!Number.isInteger(w) || !Number.isInteger(h))
    throw Error("Tileset must divide evenly");
  return Array.from({ length: m.across * m.down }, (_, i) => ({
    name: String(i),
    x: (i % m.across) * w,
    y: Math.floor(i / m.across) * h,
    w,
    h,
    width: w,
    height: h,
    rotated: false,
    ox: 0,
    oy: 0,
  }));
}
