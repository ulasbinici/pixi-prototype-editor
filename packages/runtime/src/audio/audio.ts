import { runtimePlugins } from "../plugins";
import type { webaudio } from "@pixi/sound";
import { regionFor, type Scene } from "@orbit/core";
export type AudioData = {
  bytes: Uint8Array;
  buffer: AudioBuffer;
  json?: Uint8Array;
};
const context = () =>
  runtimePlugins.get("audio").sound.context as webaudio.WebAudioContext;
export async function decodeAudio(
  bytes: Uint8Array,
  json?: Uint8Array,
): Promise<AudioData> {
  await runtimePlugins.load("audio");
  const buffer = await context().audioContext.decodeAudioData(
    new Uint8Array(bytes).buffer,
  );
  return { bytes, buffer, json };
}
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
    await runtimePlugins.load("audio");
    if (this.generation !== generation) return;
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
