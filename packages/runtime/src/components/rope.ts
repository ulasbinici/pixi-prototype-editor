import { MeshRope, Point, Texture, type RopeGeometry } from "pixi.js";
import type { Item, Motion } from "@orbit/core";
import { pathSampler } from "../animation/path";

export function createRope(i: Item, texture: Texture = Texture.WHITE) {
  const r = i.rope!;
  const points = Array.from({ length: r.segments + 1 }, () => new Point());
  const mesh = new MeshRope({
    points,
    texture,
    width: r.width / (r.textureScale || 1),
    textureScale: r.textureScale,
  });
  // Control width ourselves. Pixi's default hook replaces it with texture.height.
  mesh.onRender = null;
  const geometry = mesh.geometry as RopeGeometry;
  function update(item: Item, m: Motion | undefined, time: number) {
    const path = m && pathSampler(m);
    if (!path) {
      mesh.visible = false;
      return;
    }
    const start = 0,
      end = 1;
    points.forEach((point, index) =>
      point.copyFrom(path.at(start + ((end - start) * index) / r.segments)),
    );
    geometry.update();
    if (r.taper) {
      const buffer = geometry.buffers[0],
        v = buffer.data;
      points.forEach((point, index) => {
        const weight = r.taper * (1 - index / r.segments);
        for (let k = index * 4; k < index * 4 + 4; k += 2) {
          v[k] += (point.x - v[k]) * weight;
          v[k + 1] += (point.y - v[k + 1]) * weight;
        }
      });
      buffer.update();
    }
  }
  return { mesh, update };
}
