import type { Tilemap } from "@orbit/core";
export const tileTools = [
  "Brush",
  "Eraser",
  "Rectangle",
  "Fill",
  "Select",
] as const;
export type TileTool = (typeof tileTools)[number];
/** Index a local pixel, returning -1 beyond the authored map. */
export function cellAt(m: Tilemap, x: number, y: number) {
  const col = Math.floor(x / m.size),
    row = Math.floor(y / (m.height ?? m.size));
  return col >= 0 && col < m.columns && row >= 0 && row < m.rows
    ? row * m.columns + col
    : -1;
}
export function stroke(m: Tilemap, tool: TileTool, start: number) {
  const cells = new Set<number>();
  const w = m.columns;
  let last = start;
  function visit(end: number) {
    if (end < 0 || end >= m.cells.length) {
      last = -1;
      return;
    }
    if (tool === "Fill") {
      if (cells.size) return;
      const pending = [start];
      while (pending.length) {
        const i = pending.pop()!;
        if (cells.has(i) || m.cells[i] !== m.cells[start]) continue;
        cells.add(i);
        if (i % w) pending.push(i - 1);
        if (i % w < w - 1) pending.push(i + 1);
        if (i >= w) pending.push(i - w);
        if (i + w < m.cells.length) pending.push(i + w);
      }
      return;
    }
    const from =
      tool === "Rectangle" || tool === "Select" ? start : last < 0 ? end : last;
    const x = from % w,
      y = Math.floor(from / w),
      dx = (end % w) - x,
      dy = Math.floor(end / w) - y;
    if (tool === "Rectangle" || tool === "Select") {
      cells.clear();
      for (let row = Math.min(y, y + dy); row <= Math.max(y, y + dy); row++)
        for (let col = Math.min(x, x + dx); col <= Math.max(x, x + dx); col++)
          cells.add(row * w + col);
    } else {
      const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
      for (let n = 0; n <= steps; n++)
        cells.add(
          Math.round(y + (dy * n) / steps) * w +
            Math.round(x + (dx * n) / steps),
        );
    }
    last = end;
  }
  visit(start);
  return { cells, visit };
}
