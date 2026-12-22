import { compileBehaviors } from "./particleBehaviors";
import { normalizeEmitter } from "@orbit/core";
import {
  births,
  type EmitterSettings,
  type Item,
  type Scene,
} from "@orbit/core";
import { Particle, ParticleContainer, type Texture } from "pixi.js";
import { createTimeline } from "../animation/timeline";
import { motionPose } from "../animation/path";

export function createEmitter(
  s: Scene,
  item: Item,
  p: EmitterSettings,
  texture: Texture,
) {
  p = normalizeEmitter(p);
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
  const apply = compileBehaviors(p.behaviors, layer);
  const pool: Particle[] = [];
  const state = { ...item };
  const clips = s.clips.filter(
    (c) =>
      c.target === item.id &&
      ["x", "y", "rotation", "scale", "stretchX", "stretchY"].includes(c.field),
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
    births(p, time, (birth, seed, index) => {
      if (last !== birth) {
        track?.time(birth, true);
        origin = motionPose(state, birth);
        last = birth;
      }
      const age = Math.max(0, time - birth),
        u = Math.min(1, age / p.life);
      const part = (pool[count] ??= new Particle({
        texture,
        anchorX: 0.5,
        anchorY: 0.5,
      }));
      if (layer.particleChildren.length <= count) layer.addParticle(part);
      count++;
      const r = (origin.rotation * Math.PI) / 180,
        q = r - (origin.skewX ?? 0),
        ox = p.offsetX * origin.scale * (origin.stretchX ?? 1),
        oy = p.offsetY * origin.scale * (origin.stretchY ?? 1);
      part.x = origin.x + Math.cos(r) * ox - Math.sin(q) * oy;
      part.y = origin.y + Math.sin(r) * ox + Math.cos(q) * oy;
      apply(part, u, age, seed, index, p.angle, p.spread);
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
