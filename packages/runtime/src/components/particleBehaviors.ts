import type { Behavior, Stop, BehaviorValue } from "@orbit/core";
import type { Particle, ParticleContainer } from "pixi.js";
const radians = Math.PI / 180;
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
function curve(
  input: BehaviorValue,
  mode: "number" | "color" | "speed" = "number",
) {
  const keys = (input as Stop[]).map((k) => ({
    t: k.time,
    v: typeof k.value === "string" ? parseInt(k.value.slice(1), 16) : k.value,
  }));
  return (u: number) => {
    let area = 0;
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1],
        b = keys[i],
        dt = Math.min(u, b.t) - a.t;
      const f = dt / (b.t - a.t);
      if (mode === "speed") area += (dt * (a.v + mix(a.v, b.v, f))) / 2;
      if (u <= b.t)
        return mode === "speed"
          ? area
          : mode === "color"
            ? tint(a.v, b.v, f)
            : mix(a.v, b.v, f);
    }
    return keys[keys.length - 1].v;
  };
}
export function compileBehaviors(
  list: Behavior[],
  layer: ParticleContainer<Particle>,
) {
  type Fn = (
    part: Particle,
    u: number,
    age: number,
    seed: number,
    index: number,
  ) => void;
  const actions: Fn[] = [];
  let dir = 0,
    distance = 0,
    size = 0;
  for (const b of list) {
    if (!b.enabled) continue;
    const c = b.config,
      n = (key: string) => c[key] as number;
    const range = (lo: string, hi: string, seed: number) =>
      mix(n(lo), n(hi), random(seed));
    switch (b.type) {
      case "blendMode":
        layer.blendMode = c.mode as typeof layer.blendMode;
        break;
      case "spawnShape":
        actions.unshift((p, u, t, s) => {
          const a = random(s ^ 721),
            b = random(s ^ 422);
          if (c.shape === "Rectangle") {
            p.x += (a - 0.5) * n("width");
            p.y += (b - 0.5) * n("height");
          } else {
            const r = c.shape === "Ring" ? 0.5 : Math.sqrt(b) / 2;
            p.x += r * Math.cos(a * Math.PI * 2) * n("width");
            p.y += r * Math.sin(a * Math.PI * 2) * n("height");
          }
        });
        break;
      case "spawnTorus": {
        const inner2 = n("minRadius") ** 2;
        const outer2 = n("maxRadius") ** 2;
        actions.unshift((p, u, t, s) => {
          // Sample area uniformly across the annulus.
          const radius = Math.sqrt(mix(inner2, outer2, random(s ^ 422)));
          const angle = random(s ^ 721) * Math.PI * 2;
          p.x += radius * Math.cos(angle);
          p.y += radius * Math.sin(angle);
        });
        break;
      }
      case "spawnBurst":
        actions.unshift((p, u, t, s, i) => {
          dir = (n("start") + i * n("spacing")) * radians;
          p.x += Math.cos(dir) * n("distance");
          p.y += Math.sin(dir) * n("distance");
        });
        break;
      case "moveAcceleration":
        actions.push((p, u, t, s) => {
          distance = range("minStart", "maxStart", s ^ 0x1463) * t;
          p.x += (n("x") * t * t) / 2;
          p.y += (n("y") * t * t) / 2;
        });
        break;
      case "moveSpeedStatic":
        actions.push((p, u, t, s) => {
          distance = range("min", "max", s ^ 0x1463) * t;
        });
        break;
      case "moveSpeed": {
        const speed = curve(c.speed, "speed");
        actions.push((p, u, t, s) => {
          distance = u
            ? ((speed(u) * t) / u) * mix(n("minMult"), 1, random(s ^ 0x1463))
            : 0;
        });
        break;
      }
      case "rotation":
        actions.push((p, u, t, s) => {
          p.rotation =
            (range("minStart", "maxStart", s ^ 35) +
              range("minSpeed", "maxSpeed", s ^ 64) * t +
              (n("accel") * t * t) / 2) *
            radians;
        });
        break;
      case "rotationStatic":
        actions.push((p, u, t, s) => {
          p.rotation = range("min", "max", s ^ 35) * radians;
        });
        break;
      case "noRotation":
        actions.push((p) => {
          p.rotation = n("rotation") * radians;
        });
        break;
      case "color": {
        const f = curve(c.color, "color");
        actions.push((p, u) => {
          p.tint = f(u);
        });
        break;
      }
      case "colorStatic":
        actions.push((p) => {
          p.tint = c.color as string;
        });
        break;
      case "rngcolor": {
        const colors = (c.colour as Stop[]).map((k) => k.value as string);
        actions.push((p, u, t, s) => {
          p.tint = colors[Math.floor(random(s ^ 345) * colors.length)];
        });
        break;
      }
      case "alpha": {
        const f = curve(c.alpha);
        actions.push((p, u) => {
          p.alpha = f(u);
        });
        break;
      }
      case "alphaStatic":
        actions.push((p) => {
          p.alpha = n("alpha");
        });
        break;
      case "scale": {
        const f = curve(c.size);
        actions.push((p, u, t, s) => {
          size = f(u) * mix(n("minMult"), 1, random(s ^ 691));
        });
        break;
      }
      case "scaleStatic":
        actions.push((p, u, t, s) => {
          size = range("min", "max", s ^ 691);
        });
        break;
    }
  }
  return (
    p: Particle,
    u: number,
    t: number,
    seed: number,
    index: number,
    angle: number,
    spread: number,
  ) => {
    dir = (angle + (random(seed) - 0.5) * spread) * radians;
    distance = 0;
    size = 12;
    p.tint = 0xffffff;
    p.rotation = 0;
    p.alpha = 1;
    for (const action of actions) action(p, u, t, seed, index);
    p.x += Math.cos(dir) * distance;
    p.y += Math.sin(dir) * distance;
    p.scaleX = p.scaleY = size / Math.max(p.texture.width, p.texture.height);
  };
}
