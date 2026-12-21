import { MeshRope, Point, Texture, type RopeGeometry } from "pixi.js";
import type { Item, Motion } from "@orbit/core";
import { pathSampler, pathProgress } from "../animation/path";

export function createRope(i: Item, texture: Texture = Texture.WHITE) {
  const r = i.rope!;
  const points = Array.from({ length: r.segments + 1 }, () => new Point());
  const mesh = new MeshRope({
    points,
    texture,
    width: r.width,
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
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const lo = clamp(item.ropeStart ?? 0),
      hi = clamp(item.ropeEnd ?? 1);
    const manual =
      item.keyed?.includes("ropeProgress") ||
      (item.ropeProgress !== 0 && item.ropeProgress !== undefined);
    const { progress, back } = manual
      ? { progress: clamp(item.ropeProgress ?? 0), back: false }
      : pathProgress(m!, time);
    const head = lo + (hi - lo) * progress;
    const size = Math.min(Math.abs(hi - lo), r.length / path.length);
    const step = Math.sign(hi - lo) * size;
    let start = lo,
      end = hi;
    if (r.mode === "Reveal") end = head;
    if (r.mode === "Follow Path") {
      start = lo + (hi - lo - step) * progress;
      end = start + step;
    }
    if (r.mode === "Trail") {
      end = head;
      start = back
        ? head + Math.sign(hi - lo) * Math.min(size, Math.abs(hi - head))
        : head - Math.sign(hi - lo) * Math.min(size, Math.abs(head - lo));
    }
    if (Math.abs(end - start) < 1e-7) {
      mesh.visible = false;
      return;
    }
    points.forEach((point, index) =>
      point.copyFrom(path.at(start + ((end - start) * index) / r.segments)),
    );
    geometry.update();
    if (r.taper || r.textureScale) {
      const buffer = geometry.buffers[0],
        v = buffer.data;
      points.forEach((point, index) => {
        const weight =
          1 - (1 - r.taper * (1 - index / r.segments)) / (r.textureScale || 1);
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
