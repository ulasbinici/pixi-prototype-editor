import { pathData, type Item, type Motion } from "@orbit/core";
import { gsap } from "gsap";
import { MotionPathPlugin as plugin } from "gsap/MotionPathPlugin";
gsap.registerPlugin(plugin);
const cache = new WeakMap<Motion, ReturnType<typeof plugin.getRawPath>>();
export function motionPose(item: Item, time: number) {
  const m = item.motion;
  if (!m || m.points.length < 2 || time < m.start) return item;
  let raw = cache.get(m);
  if (!raw) {
    raw = plugin.getRawPath(pathData(m));
    if (!raw.length) return item;
    plugin.cacheRawPathMeasurements(raw, 48);
    cache.set(m, raw);
  }
  const cycles = Math.min(m.repeat + 1, (time - m.start) / m.duration);
  const index = Math.min(m.repeat, Math.floor(cycles));
  const back = m.yoyo && index % 2 === 1;
  const progress = gsap.parseEase(m.ease)(
    back ? 1 - (cycles - index) : cycles - index,
  );
  const p = plugin.getPositionOnPath(raw, progress, true);
  if (!Number.isFinite(p.x + p.y)) return item;
  const angle = "angle" in p && Number.isFinite(p.angle) ? p.angle : 0;
  return {
    ...item,
    x: item.x + p.x,
    y: item.y + p.y,
    rotation: m.orient ? angle + m.offset + (back ? 180 : 0) : item.rotation,
  };
}
