import {
  births,
  type EmitterSettings,
  type Item,
  type Scene,
} from "@orbit/core";
import { Particle, ParticleContainer, type Texture } from "pixi.js";
import { createTimeline } from "../animation/timeline";
import { motionPose } from "../animation/path";

function random(seed: number) {
  let x = Math.imul(seed ^ (seed >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function tint(a: number, b: number, t: number) {
  let value = 0;
  for (let shift = 0; shift <= 16; shift += 8)
    value |=
      Math.round(mix((a >> shift) & 255, (b >> shift) & 255, t)) << shift;
  return value;
}
export function createEmitter(
  s: Scene,
  item: Item,
  p: EmitterSettings,
  texture: Texture,
) {
  const layer = new ParticleContainer<Particle>({
    texture,
    dynamicProperties: {
      position: true,
      rotation: true,
      vertex: true,
      color: true,
    },
  });
  layer.label = "Particles · " + item.name;
  layer.blendMode = p.additive ? "add" : "normal";
  const pool: Particle[] = [];
  const colors = [p.colorStart, p.colorMid, p.colorEnd].map((x) =>
    parseInt(x.slice(1), 16),
  );
  const state = { ...item };
  const clips = s.clips.filter(
    (c) => c.target === item.id && (c.field === "x" || c.field === "y"),
  );
  // An independent position track keeps sampling past births off the live timeline.
  const track = clips.length
    ? createTimeline(
        { ...s, items: [item], clips, audioClips: [] },
        new Map([[item.id, state]]),
      )
    : undefined;
  function sample(time: number) {
    let count = 0,
      last = -1,
      origin = state;
    births(p, time, (birth, seed) => {
      if (last !== birth) {
        track?.time(birth, true);
        origin = motionPose(state, birth);
        last = birth;
      }
      const age = Math.max(0, time - birth),
        u = Math.min(1, age / p.life);
      const phase = u < 0.5 ? 0 : 1,
        t = u * 2 - phase;
      const angle =
        ((p.angle + (random(seed) - 0.5) * p.spread) * Math.PI) / 180;
      const distance = p.speed * age * (0.65 + 0.7 * random(seed ^ 0x1463));
      const part = (pool[count] ??= new Particle({
        texture,
        anchorX: 0.5,
        anchorY: 0.5,
      }));
      if (layer.particleChildren.length <= count) layer.addParticle(part);
      count++;
      part.x = origin.x + Math.cos(angle) * distance;
      part.y =
        origin.y + Math.sin(angle) * distance + (p.gravity * age * age) / 2;
      part.rotation = (p.spin * age * Math.PI) / 180;
      part.alpha = phase
        ? mix(p.alphaMid, p.alphaEnd, t)
        : mix(p.alphaStart, p.alphaMid, t);
      part.tint = tint(colors[phase], colors[phase + 1], t);
      const size = phase
        ? mix(p.sizeMid, p.sizeEnd, t)
        : mix(p.sizeStart, p.sizeMid, t);
      part.scaleX = part.scaleY =
        size / Math.max(texture.width, texture.height);
    });
    if (layer.particleChildren.length > count) layer.removeParticles(count);
  }
  return {
    layer,
    sample,
    destroy() {
      track?.kill();
      layer.removeParticles();
      pool.length = 0;
    },
  };
}
