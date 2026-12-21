import { sound, type webaudio } from "@pixi/sound";
import type { Scene } from "./runtime";
export type SoundRegion = {
  name: string;
  start: number;
  end: number;
  loop: boolean;
};
export type SoundAsset = {
  id: string;
  name: string;
  path: string;
  duration: number;
  map?: string;
  regions: SoundRegion[];
};
export type SoundClip = {
  id: string;
  asset: string;
  region: string;
  start: number;
  volume: number;
  speed: number;
  loop: boolean;
  muted: boolean;
};
export type AudioData = {
  bytes: Uint8Array;
  buffer: AudioBuffer;
  json?: Uint8Array;
};
export const audioFormat = /\.(mp3|wav|ogg|m4a|aac|webm|flac)$/i;
const context = () => sound.context as webaudio.WebAudioContext;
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
export async function decodeAudio(
  bytes: Uint8Array,
  json?: Uint8Array,
): Promise<AudioData> {
  const buffer = await context().audioContext.decodeAudioData(
    new Uint8Array(bytes).buffer,
  );
  return { bytes, buffer, json };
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
      !/^audio\/[\w-]+\.\w+$/.test(a.path) ||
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
export class AudioPlayer {
  private voices = new Set<AudioBufferSourceNode>();
  private generation = 0;
  stop() {
    this.generation++;
    for (const node of this.voices) {
      node.stop();
      node.disconnect();
    }
    this.voices.clear();
  }
  async play(scene: Scene, bank: Map<string, AudioData>, from: number) {
    this.stop();
    const generation = this.generation;
    if (!scene.audioClips?.length) return;
    const bus = context(),
      ctx = bus.audioContext;
    if (ctx.state !== "running") await ctx.resume();
    if (this.generation !== generation) return;
    const now = ctx.currentTime;
    for (const c of scene.audioClips) {
      if (c.muted || !c.volume) continue;
      const r = regionFor(scene, c),
        buffer = bank.get(c.asset)?.buffer;
      if (!buffer) throw Error("Missing audio data");
      const length = r.end - r.start,
        elapsed = Math.max(0, from - c.start) * c.speed;
      if (!c.loop && elapsed >= length) continue;
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.value = c.speed;
      source.loop = c.loop;
      source.loopStart = r.start;
      source.loopEnd = r.end;
      gain.gain.value = c.volume;
      source.connect(gain).connect(bus.analyser);
      this.voices.add(source);
      source.onended = () => {
        this.voices.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      const when = now + Math.max(0, c.start - from),
        offset = r.start + (elapsed % length);
      if (c.loop) source.start(when, offset);
      else source.start(when, offset, r.end - offset);
    }
  }
}
