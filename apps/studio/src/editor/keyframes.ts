import { motionPose } from "@orbit/runtime";
import { gsap } from "gsap";
import type { Scene, Item, Field } from "@orbit/core";

export type Frame = { id: string; time: number; value: number; ease: string };
export const names = {
  ropeStart: "Start offset",
  ropeEnd: "End offset",
  ropeProgress: "Progress",
  fontSize: "Font size",
  letterSpacing: "Spacing",
  x: "Position X",
  y: "Position Y",
  rotation: "Rotation",
  scale: "Scale",
  alpha: "Alpha",
  width: "Width",
  height: "Height",
  radius: "Radius",
  fillAlpha: "Fill opacity",
  strokeWidth: "Stroke width",
};
export const eases = [
  "none",
  "power1.in",
  "power1.out",
  "power2.in",
  "power2.out",
  "power2.inOut",
  "sine.inOut",
  "back.out",
  "elastic.out",
  "bounce.out",
];
import { round } from "@orbit/core/utils";
export { round };

// Keep v1 clips as the playback format. A delayed tween has a flat segment before its start.
export function readTrack(s: Scene, item: Item, field: Field): Frame[] {
  const clips = s.clips
    .filter((c) => c.target === item.id && c.field === field)
    .sort((a, b) => a.start - b.start);
  if (!clips.length && !item.keyed?.includes(field)) return [];
  const keys = [
    { id: "base-" + field, time: 0, value: item[field] ?? 0, ease: "none" },
  ];
  for (const c of clips) {
    const last = keys[keys.length - 1];
    if (c.start > last.time + 1e-7)
      keys.push({
        id: "gap-" + c.id,
        time: c.start,
        value: last.value,
        ease: "none",
      });
    keys.push({
      id: c.id,
      time: round(c.start + c.duration),
      value: c.to,
      ease: c.ease,
    });
  }
  return keys;
}
export function writeTrack(
  s: Scene,
  target: string,
  field: Field,
  keys: Frame[],
) {
  const item = s.items.find((i) => i.id === target)!;
  item.keyed = (item.keyed ?? []).filter((k) => k !== field);
  const index = s.clips.findIndex(
    (c) => c.target === target && c.field === field,
  );
  s.clips = s.clips.filter((c) => c.target !== target || c.field !== field);
  if (!keys.length) return;
  item.keyed.push(field);
  item[field] = keys[0].value;
  const clips = keys.slice(1).map((key, index) => ({
    id: key.id,
    target,
    field,
    start: keys[index].time,
    duration: round(key.time - keys[index].time),
    to: key.value,
    ease: key.ease,
  }));
  s.clips.splice(index < 0 ? s.clips.length : index, 0, ...clips);
}
export function sample(keys: Frame[], t: number, base: number) {
  if (!keys.length) return base;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1],
      b = keys[i];
    if (t <= b.time)
      return round(
        a.value +
          (b.value - a.value) *
            gsap.parseEase(b.ease)((t - a.time) / (b.time - a.time)),
      );
  }
  return keys[keys.length - 1].value;
}
export function curve(ease: string) {
  const fn = gsap.parseEase(ease);
  return Array.from(
    { length: 81 },
    (_, i) => i * 1.75 + "," + (48 - 38 * fn(i / 80)),
  ).join(" ");
}

// Hit testing and gizmos need the evaluated pose, without changing the stored starting values.
export function poseAt(s: Scene, time: number): Scene {
  if (!time && !s.items.some((i) => i.motion)) return s;
  const items = s.items.map((item) => {
    const pose = { ...item };
    const fields = new Set(
      s.clips.filter((c) => c.target === item.id).map((c) => c.field),
    );
    for (const field of fields)
      pose[field] = sample(readTrack(s, item, field), time, item[field] ?? 0);
    return motionPose(pose, time);
  });
  return { ...s, items };
}
export function setPoseKey(
  scene: Scene,
  id: string,
  field: Field,
  time: number,
  value: number,
  create: boolean,
  newId: string,
) {
  const item = scene.items.find((i) => i.id === id)!;
  const keys = readTrack(scene, item, field);
  const existing = keys.find((k) => k.time === time);
  if (!existing && !create) return;
  if (existing) existing.value = value;
  else {
    if (!keys.length && time > 0)
      keys.push({
        id: "base-" + field,
        time: 0,
        value: item[field] ?? 0,
        ease: "none",
      });
    keys.push({
      id: time === 0 ? "base-" + field : newId,
      time,
      value,
      ease: "none",
    });
    keys.sort((a, b) => a.time - b.time);
  }
  writeTrack(scene, id, field, keys);
  return existing?.id ?? (time === 0 ? "base-" + field : newId);
}
