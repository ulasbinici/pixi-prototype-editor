import type { Knot, Point, Motion } from "@orbit/core";
// Adapted from pixijs-particle-tail/path-editor/shapes.ts. Studio stores relative cubic knots.
type Values = Record<string, number>;
type Spec = [
  label: string,
  min: number,
  max: number,
  step: number,
  initial: number,
];
type Shape = {
  fields: Record<string, Spec>;
  point: (t: number, p: Values) => number[];
};
export type Template = {
  name: string;
  params: Values;
};
const tau = 2 * Math.PI;
const width: Spec = ["Width (px)", 20, 3000, 1, 480];
const phase: Spec = ["Phase (°)", -180, 180, 5, 0];
const amplitude: Spec = ["Amplitude (px)", 1, 960, 1, 70];
export const shapes: Record<string, Shape> = {
  Spiral: {
    fields: {
      turns: ["Turns", 0.25, 12, 0.25, 2.5],
      diameter: ["Diameter (px)", 20, 2000, 1, 360],
      inner: ["Inner radius (%)", 0, 90, 1, 10],
      angle: ["Rotation (°)", -180, 180, 5, 0],
    },
    point(t, p) {
      const r = p.diameter * 0.5 * (t + ((1 - t) * p.inner) / 100),
        a = tau * (t * p.turns + p.angle / 360);
      return [r * Math.cos(a), r * Math.sin(a)];
    },
  },
  Wave: {
    fields: {
      repeat: ["Repeat", 0.5, 12, 0.25, 2],
      wavelength: ["Wavelength (px)", 20, 1800, 1, 240],
      amplitude,
      phase,
    },
    point: (t, p) => [
      (t - 0.5) * p.repeat * p.wavelength,
      p.amplitude * Math.sin(tau * (p.repeat * t + p.phase / 360)),
    ],
  },
  Arc: {
    fields: {
      width,
      height: ["Height (px)", -960, 960, 1, 150],
      peak: ["Peak position (%)", 10, 90, 1, 50],
    },
    point(t, p) {
      const peak = p.peak / 100;
      const u = t < peak ? t / peak : (1 - t) / (1 - peak);
      return [
        (t - 0.5) * p.width,
        p.height * (0.5 - Math.sin((u * Math.PI) / 2)),
      ];
    },
  },
  Swirl: {
    fields: {
      width,
      repeat: ["Loops", 0.5, 8, 0.25, 1.5],
      radius: ["Loop width (px)", 80, 960, 1, 250],
      height: ["Loop height (px)", 80, 980, 1, 210],
      phase,
    },
    point(t, p) {
      const a = tau * (p.repeat * t + p.phase / 360);
      return [
        p.width * (t - 0.5) + p.radius * 0.5 * Math.sin(a),
        -p.height * 0.5 * Math.cos(a),
      ];
    },
  },
  Zigzag: {
    fields: {
      repeat: ["Peaks", 1, 24, 1, 3],
      width,
      amplitude,
      skew: ["Peak position (%)", 10, 90, 1, 50],
    },
    point(t, p) {
      const i = Math.round(t * 2 * p.repeat),
        odd = i % 2;
      return [
        p.width * (t - 0.5 + (odd * (p.skew / 100 - 0.5)) / p.repeat),
        p.amplitude * (odd ? -1 : 1),
      ];
    },
  },
  Sweep: {
    fields: {
      width,
      height: ["Height (px)", -960, 960, 1, 150],
      bend: ["Bend position (%)", 10, 90, 1, 50],
      ease: ["Curvature", 1, 5, 0.1, 1],
    },
    point(t, p) {
      const u =
        t < p.bend / 100 ? t / (p.bend / 100) : (1 - t) / (1 - p.bend / 100);
      return [
        p.width * (t - 0.5),
        p.height * (Math.sin((u * Math.PI) / 2) ** (2 * p.ease) - 0.5),
      ];
    },
  },
};
export function template(name: string): Template {
  return {
    name,
    params: Object.fromEntries(
      Object.entries(shapes[name].fields).map(([key, s]) => [key, s[4]]),
    ),
  };
}

export function activePreset(m: Motion) {
  const p = m.preset;
  if (!p || !Object.hasOwn(shapes, p.name)) return;
  const spec = shapes[p.name];
  if (
    Object.entries(spec.fields).every(([key, [, min, max, step]]) => {
      const value = p.params[key];
      return (
        Number.isFinite(value) &&
        value >= min &&
        value <= max &&
        (step !== 1 || Number.isInteger(value))
      );
    })
  )
    return p;
}
export function generate(preset: Template): Knot[] {
  const { name, params: p } = preset;
  const shape = shapes[name];
  const [ox, oy] = shape.point(0, p);
  const at = (t: number): Point => {
    const [x, y] = shape.point(t, p);
    return { x: x - ox, y: y - oy };
  };
  if (name === "Zigzag")
    return Array.from({ length: 2 * p.repeat + 1 }, (_, i) =>
      at(i / (2 * p.repeat)),
    );
  const peak = (p.peak ?? p.bend) / 100;
  const count = Math.ceil((p.turns ?? p.repeat ?? 1) * 4);
  const times =
    name === "Arc"
      ? [0, peak, 1]
      : name === "Sweep"
        ? Array.from({ length: 13 }, (_, i) =>
            i <= 6 ? (peak * i) / 6 : peak + ((1 - peak) * (i - 6)) / 6,
          )
        : Array.from({ length: count + 1 }, (_, i) => i / count);
  // Approximate endpoint derivatives separately so asymmetric peaks keep their position.
  const points: Knot[] = times.map(at);
  for (let i = 1; i < times.length; i++) {
    const a = times[i - 1],
      b = times[i];
    function control(t: number, step: number) {
      const pos = at(t),
        near = at(t + step / 10000);
      return {
        x: pos.x + ((near.x - pos.x) * 10000) / 3,
        y: pos.y + ((near.y - pos.y) * 10000) / 3,
      };
    }
    points[i - 1].outgoing = control(a, b - a);
    points[i].incoming = control(b, a - b);
  }
  return points;
}
