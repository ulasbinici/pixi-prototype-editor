import { pathData, type Item, type Motion } from "@orbit/core";
import { gsap } from "gsap";
import { MotionPathPlugin as plugin } from "gsap/MotionPathPlugin";
gsap.registerPlugin(plugin);
const cache = new WeakMap<Motion, ReturnType<typeof plugin.getRawPath>>();
export function pathSampler(m: Motion) {
  if (m.points.length < 2) return;
  let raw = cache.get(m);
  if (!raw) {
    raw = plugin.getRawPath(pathData(m));
    if (!raw.length) return;
    plugin.cacheRawPathMeasurements(raw, 48);
    cache.set(m, raw);
  }
  const path = raw;
  const length = Number("totalLength" in path ? path.totalLength : 0);
  if (!(length > 0)) return;
  return {
    length,
    at(progress: number) {
      return plugin.getPositionOnPath(
        path,
        Math.min(1, Math.max(0, progress)),
        true,
      );
    },
  };
}
export function pathProgress(m: Motion, time: number) {
  if (time < m.start) return { progress: 0, back: false };
  const elapsed = (time - m.start) / m.duration;
  const cycles = m.repeat === -1 ? elapsed : Math.min(m.repeat + 1, elapsed);
  // GSAP holds the previous pass's endpoint at an exact repeat boundary.
  const index = Math.max(0, Math.ceil(cycles) - 1);
  const back = m.yoyo && index % 2 === 1;
  const progress = gsap.parseEase(m.ease)(
    back ? 1 - (cycles - index) : cycles - index,
  );
  return { progress, back };
}
export function motionPose(item: Item, time: number) {
  const m = item.motion;
  if (item.rope || !m || time < m.start) return item;
  const sampler = pathSampler(m);
  if (!sampler) return item;
  const { progress, back } = pathProgress(m, time);
  const p = sampler.at(progress);
  if (!Number.isFinite(p.x + p.y)) return item;
  const angle = "angle" in p && Number.isFinite(p.angle) ? p.angle : 0;
  return {
    ...item,
    x: item.x + p.x,
    y: item.y + p.y,
    rotation: m.orient ? angle + m.offset + (back ? 180 : 0) : item.rotation,
  };
}
