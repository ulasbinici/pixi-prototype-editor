import type { Asset } from "../scene/model";
export const particleLimits = {
  start: [0, 600, 0.05],
  duration: [0.05, 60, 0.05],
  rate: [0, 240, 1],
  burst: [0, 256, 1],
  life: [0.05, 10, 0.05],
  angle: [-360, 360, 1],
  spread: [0, 360, 1],
  speed: [0, 2000, 1],
  gravity: [-3000, 3000, 1],
  spin: [-1440, 1440, 1],
  seed: [1, 2147483647, 1],
  sizeStart: [0, 512, 1],
  sizeMid: [0, 512, 1],
  sizeEnd: [0, 512, 1],
  alphaStart: [0, 1, 0.01],
  alphaMid: [0, 1, 0.01],
  alphaEnd: [0, 1, 0.01],
} as const;
export type EmitterSettings = Record<keyof typeof particleLimits, number> & {
  texture: string;
  frame: string;
  loop: boolean;
  additive: boolean;
  colorStart: string;
  colorMid: string;
  colorEnd: string;
};
const stars: EmitterSettings = {
  texture: "",
  frame: "",
  loop: true,
  additive: true,
  start: 0,
  duration: 2,
  rate: 38,
  burst: 0,
  life: 0.75,
  angle: 180,
  spread: 64,
  speed: 85,
  gravity: 30,
  spin: 160,
  seed: 17,
  sizeStart: 15,
  sizeMid: 9,
  sizeEnd: 0,
  alphaStart: 1,
  alphaMid: 0.85,
  alphaEnd: 0,
  colorStart: "#fff9d6",
  colorMid: "#ffb54a",
  colorEnd: "#fa3879",
};
export const particlePresets = {
  "Star trail": stars,
  Fireworks: {
    ...stars,
    loop: false,
    rate: 0,
    burst: 96,
    spread: 360,
    speed: 260,
    gravity: 330,
    life: 1.4,
    sizeStart: 12,
    sizeMid: 8,
    colorMid: "#8effde",
    colorEnd: "#6e78ff",
  },
  Fountain: {
    ...stars,
    angle: -90,
    spread: 48,
    speed: 320,
    gravity: 480,
    life: 1.5,
    rate: 80,
    colorMid: "#7edcff",
    colorEnd: "#434cff",
  },
  Snow: {
    ...stars,
    angle: 90,
    spread: 120,
    speed: 55,
    gravity: 30,
    life: 4,
    rate: 25,
    spin: 40,
    additive: false,
    sizeStart: 3,
    sizeMid: 11,
    sizeEnd: 4,
    colorMid: "#ebf9ff",
    colorEnd: "#c2e7ff",
  },
} satisfies Record<string, EmitterSettings>;
export function checkEmitter(p: EmitterSettings, assets?: Asset[]) {
  if (
    !p ||
    typeof p !== "object" ||
    Object.keys(p).some((k) => !Object.hasOwn(stars, k)) ||
    typeof p.loop !== "boolean" ||
    typeof p.additive !== "boolean" ||
    typeof p.texture !== "string" ||
    typeof p.frame !== "string" ||
    ![p.colorStart, p.colorMid, p.colorEnd].every(
      (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c),
    )
  )
    throw Error("Invalid particle settings");
  for (const key of Object.keys(
    particleLimits,
  ) as (keyof typeof particleLimits)[]) {
    const [min, max] = particleLimits[key],
      v = p[key];
    if (
      !Number.isFinite(v) ||
      v < min ||
      v > max ||
      (["rate", "burst", "seed"].includes(key) && !Number.isInteger(v))
    )
      throw Error("Invalid particle " + key);
  }
  if (!p.texture && p.frame) throw Error("Missing particle texture");
  if (assets && p.texture) {
    const a = assets.find((a) => a.id === p.texture);
    if (
      !a ||
      a.spine ||
      (a.frames ? !a.frames.some((f) => f.name === p.frame) : !!p.frame)
    )
      throw Error("Missing particle texture or atlas frame");
  }
}
export function particleEnd(p: EmitterSettings) {
  return p.start + p.duration + (p.loop ? 0 : p.life);
}
// Enumerate only the newest live particles. A direct seek costs at most one pool.
export function births(
  p: EmitterSettings,
  time: number,
  visit: (birth: number, seed: number) => void,
) {
  const elapsed = time - p.start;
  if (elapsed < 0 || !Number.isFinite(elapsed)) return;
  const count = Math.ceil(p.duration * p.rate);
  if (!count && !p.burst) return;
  let remaining = 1024;
  for (
    let cycle = p.loop ? Math.floor(elapsed / p.duration) : 0;
    cycle >= 0 && remaining;
    cycle--
  ) {
    const base = cycle * p.duration,
      local = elapsed - base;
    if (local >= p.duration + p.life) break;
    const emit = (t: number, index: number) => {
      visit(p.start + base + t, (p.seed + Math.imul(cycle, 65537) + index) | 0);
      remaining--;
    };
    for (
      let j = Math.min(count - 1, Math.floor(local * p.rate + 1e-9));
      j >= 0 && remaining && local - j / p.rate < p.life;
      j--
    )
      emit(j / p.rate, j);
    if (local < p.life)
      for (let j = 0; j < p.burst && remaining; j++) emit(0, count + j);
  }
}
