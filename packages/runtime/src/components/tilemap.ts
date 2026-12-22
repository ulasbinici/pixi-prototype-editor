import { Container, Sprite, type Texture } from "pixi.js";
import { tileRegions, type Asset, type Item } from "@orbit/core";
import { regionTexture } from "../assets/texture";
export function renderTiles(
  item: Item,
  asset: Asset,
  sheet: Texture,
  owned: Texture[],
) {
  const map = item.tilemap!;
  const root = new Container();
  const frames = new Map(
    tileRegions(asset, map, sheet.width, sheet.height).map((f) => [f.name, f]),
  );
  const cache = new Map<string, Texture>();
  map.cells.forEach((name, index) => {
    if (name === null) return;
    let texture = cache.get(name);
    if (!texture) {
      texture = regionTexture(sheet, frames.get(name)!);
      cache.set(name, texture);
      owned.push(texture);
    }
    const tile = root.addChild(new Sprite(texture));
    tile.position.set(
      ((index % map.columns) - item.anchorX * map.columns) * map.size,
      (Math.floor(index / map.columns) - item.anchorY * map.rows) *
        (map.height ?? map.size),
    );
    tile.width = map.size;
    tile.height = map.height ?? map.size;
  });
  return root;
}
