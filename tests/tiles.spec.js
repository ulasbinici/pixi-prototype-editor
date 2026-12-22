import { stroke, cellAt } from "../apps/studio/src/tools/tileStroke";
import { test, expect } from "@playwright/test";
import { blank, createTilemap, check, serializeScene } from "@orbit/core";
test("tilemaps round trip and reject missing cells or unknown frames", () => {
  const scene = blank(),
    a = { id: "a", name: "Tiles", path: "assets/tiles.png" };
  scene.assets.push(a);
  const item = createTilemap(scene, a);
  scene.items.push(item);
  item.tilemap.cells[1] = "0";
  expect(JSON.parse(serializeScene(scene).json)).toEqual(scene);
  item.tilemap.cells[1] = "1";
  expect(() => check(scene)).toThrow(/frame/);
  item.tilemap.cells.pop();
  expect(() => check(scene)).toThrow(/tilemap/);
});

test("tile strokes interpolate, bound rectangles and respect fill barriers", () => {
  const m = {
    size: 32,
    columns: 4,
    rows: 2,
    cells: [null, null, "x", null, null, null, "x", null],
  };
  expect(cellAt(m, -1, 0)).toBe(-1);
  expect([...stroke(m, "Fill", 0).cells].sort()).toEqual([0, 1, 4, 5]);
  const line = stroke(m, "Brush", 0);
  line.visit(3);
  expect([...line.cells]).toEqual([0, 1, 2, 3]);
  const rect = stroke(m, "Rectangle", 7);
  rect.visit(2);
  expect([...rect.cells]).toEqual([2, 3, 6, 7]);
});
