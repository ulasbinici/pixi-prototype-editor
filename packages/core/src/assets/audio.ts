import type { Scene, SoundRegion, SoundClip } from "../scene/model";
export const audioFormat = /\.(mp3|wav|ogg|m4a|aac|webm|flac)$/i;
export function parseRegions(
  json: Uint8Array | undefined,
  duration: number,
): SoundRegion[] {
  if (!json)
    return [{ name: "Full sound", start: 0, end: duration, loop: false }];
  const data = JSON.parse(new TextDecoder().decode(json));
  const map = data.spritemap ?? data.sprite ?? data.sprites ?? data;
  const regions = Object.entries<any>(map).map(([name, v]) => {
    const tuple = Array.isArray(v);
    const start = tuple ? v[0] / 1000 : v.start;
    const end = tuple ? start + v[1] / 1000 : (v.end ?? start + v.duration);
    if (
      !name.trim() ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      start >= duration ||
      end <= start ||
      end > duration + 0.03
    )
      throw Error("Invalid audio sprite range: " + name);
    return {
      name,
      start,
      end: Math.min(end, duration),
      loop: !!(tuple ? v[2] : v.loop),
    };
  });
  if (!regions.length) throw Error("No audio sprites found");
  return regions;
}
export function regionFor(s: Scene, c: SoundClip) {
  const a = s.sounds?.find((a) => a.id === c.asset);
  const region = a?.regions.find((r) => r.name === c.region);
  if (!region) throw Error("Missing audio region: " + c.region);
  return region;
}
export function clipLength(s: Scene, c: SoundClip) {
  const r = regionFor(s, c);
  return (r.end - r.start) / c.speed;
}
export function checkSounds(s: Scene) {
  const ids = new Set<string>();
  for (const a of s.sounds ?? []) {
    if (
      !a.id ||
      ids.has(a.id) ||
      !/^audio\/(?:[\w-]+\/)*[\w-]+\.\w+$/.test(a.path) ||
      !audioFormat.test(a.path) ||
      (a.map !== undefined && a.map !== a.path.replace(/\.\w+$/, ".json")) ||
      !Number.isFinite(a.duration) ||
      a.duration <= 0 ||
      !a.regions.length
    )
      throw Error("Invalid sound asset");
    ids.add(a.id);
  }
  for (const c of s.audioClips ?? []) {
    if (
      !c.id ||
      ids.has(c.id) ||
      !Number.isFinite(c.start) ||
      c.start < 0 ||
      !Number.isFinite(c.volume) ||
      c.volume < 0 ||
      c.volume > 1 ||
      !Number.isFinite(c.speed) ||
      c.speed < 0.1 ||
      c.speed > 8
    )
      throw Error("Invalid audio clip");
    ids.add(c.id);
    regionFor(s, c);
  }
}
// Schedule on the Web Audio clock, so short cues cannot fall between two video frames.
