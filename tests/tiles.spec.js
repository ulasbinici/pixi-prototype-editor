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
