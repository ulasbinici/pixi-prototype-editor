export type Stop = { time: number; value: number | string };
export type BehaviorValue = number | string | Stop[];
export type FieldSpec = {
  label: string;
  initial: BehaviorValue;
  min?: number;
  max?: number;
  curve?: boolean;
  options?: string[];
};
const n = (
  label: string,
  initial: number,
  min = -3000,
  max = 3000,
): FieldSpec => ({ label, initial, min, max });
const color = (label: string, initial: string): FieldSpec => ({
  label,
  initial,
});
const options = (label: string, ...values: string[]): FieldSpec => ({
  label,
  initial: values[0],
  options: values,
});
function curve(
  label: string,
  a: number | string,
  b: number | string,
  max = 512,
): FieldSpec {
  return {
    label,
    curve: true,
    min: 0,
    max,
    initial: [
      { time: 0, value: a },
      { time: 1, value: b },
    ],
  };
}
const low = n("Min speed", 50, 0),
  high = n("Max speed", 120, 0);
export const behaviorCatalog = {
  spawnShape: {
    group: "Spawn",
    label: "Spawn shape",
    fields: {
      shape: options("Shape", "Rectangle", "Ellipse", "Ring"),
      width: n("Width", 100, 0),
      height: n("Height", 50, 0),
    },
  },
  spawnTorus: {
    group: "Spawn",
    label: "Torus",
    fields: {
      minRadius: n("Inner radius", 40, 0),
      maxRadius: n("Outer radius", 80, 0),
    },
  },
  spawnBurst: {
    group: "Spawn",
    label: "Radial burst",
    fields: {
      start: n("Start angle", 0),
      spacing: n("Spacing (°)", 20),
      distance: n("Radius", 20, 0),
    },
  },
  moveAcceleration: {
    group: "Movement",
    label: "Acceleration",
    fields: {
      minStart: low,
      maxStart: high,
      x: n("Acceleration X", 0),
      y: n("Acceleration Y", 100),
    },
  },
  moveSpeedStatic: {
    group: "Movement",
    label: "Static speed",
    fields: { min: low, max: high },
  },
  moveSpeed: {
    group: "Movement",
    label: "Speed over life",
    fields: {
      speed: curve("Speed", 200, 0, 3000),
      minMult: n("Min multiplier", 1, 0, 1),
    },
  },
  rotation: {
    group: "Rotation",
    label: "Rotation",
    fields: {
      minStart: n("Min angle", 0),
      maxStart: n("Max angle", 0),
      minSpeed: n("Min spin", 90),
      maxSpeed: n("Max spin", 180),
      accel: n("Acceleration", 0),
    },
  },
  rotationStatic: {
    group: "Rotation",
    label: "Static rotation",
    fields: { min: n("Min angle", 0), max: n("Max angle", 360) },
  },
  noRotation: {
    group: "Rotation",
    label: "Fixed orientation",
    fields: { rotation: n("Angle", 0) },
  },
  color: {
    group: "Color",
    label: "Color over life",
    fields: { color: curve("Color", "#ffdf71", "#ec5066") },
  },
  colorStatic: {
    group: "Color",
    label: "Static color",
    fields: { color: color("Tint", "#ffe681") },
  },
  rngcolor: {
    group: "Color",
    label: "Random color",
    fields: { colour: curve("Palette", "#ff6088", "#68ffe1") },
  },
  alpha: {
    group: "Opacity",
    label: "Alpha over life",
    fields: { alpha: curve("Alpha", 1, 0, 1) },
  },
  alphaStatic: {
    group: "Opacity",
    label: "Static alpha",
    fields: { alpha: n("Alpha", 1, 0, 1) },
  },
  scale: {
    group: "Size",
    label: "Size over life",
    fields: {
      size: curve("Size (px)", 16, 0),
      minMult: n("Min multiplier", 1, 0, 1),
    },
  },
  scaleStatic: {
    group: "Size",
    label: "Static size",
    fields: { min: n("Min size", 10, 0, 512), max: n("Max size", 20, 0, 512) },
  },
  blendMode: {
    group: "Blending",
    label: "Blend mode",
    fields: { mode: options("Blend", "add", "normal", "multiply", "screen") },
  },
};
export type BehaviorType = keyof typeof behaviorCatalog;
export type Behavior = {
  type: BehaviorType;
  enabled: boolean;
  config: Record<string, BehaviorValue>;
};
export const behaviorTypes = Object.keys(behaviorCatalog) as BehaviorType[];
export function behaviorFields(type: BehaviorType): Record<string, FieldSpec> {
  return behaviorCatalog[type].fields;
}
export function makeBehavior(
  type: BehaviorType,
  overrides: Behavior["config"] = {},
): Behavior {
  return {
    type,
    enabled: true,
    config: {
      ...Object.fromEntries(
        Object.entries(behaviorFields(type)).map(([k, v]) => [
          k,
          structuredClone(v.initial),
        ]),
      ),
      ...overrides,
    },
  };
}
export function checkBehaviors(list: Behavior[]) {
  const groups = new Set<string>();
  function invalid(): never {
    throw Error("Invalid particle behavior");
  }
  if (!Array.isArray(list) || list.length > behaviorTypes.length) invalid();
  for (const b of list) {
    if (
      !b ||
      !behaviorTypes.includes(b.type) ||
      typeof b.enabled !== "boolean" ||
      !b.config ||
      typeof b.config !== "object" ||
      Array.isArray(b.config)
    )
      invalid();
    const { group } = behaviorCatalog[b.type];
    if (groups.has(group)) invalid();
    groups.add(group);
    const fields = behaviorFields(b.type);
    if (Object.keys(b.config).some((k) => !Object.hasOwn(fields, k))) invalid();
    for (const [k, spec] of Object.entries(fields)) {
      const v = b.config[k];
      function valid(value: BehaviorValue, base: BehaviorValue) {
        if (spec.options)
          return typeof value === "string" && spec.options.includes(value);
        return typeof base === "string"
          ? typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
          : typeof value === "number" &&
              Number.isFinite(value) &&
              value >= spec.min! &&
              value <= spec.max!;
      }
      if (spec.curve) {
        if (!Array.isArray(v) || v.length < 2 || v.length > 32) invalid();
        const base = (spec.initial as Stop[])[0].value;
        let last = -1;
        for (const key of v) {
          if (
            !key ||
            !Number.isFinite(key.time) ||
            key.time < 0 ||
            key.time > 1 ||
            key.time <= last ||
            !valid(key.value, base)
          )
            invalid();
          last = key.time;
        }
        if (v[0].time !== 0 || last !== 1) invalid();
      } else if (!valid(v, spec.initial)) invalid();
    }
    for (const suffix of ["", "Start", "Speed", "Radius"])
      if (b.config["min" + suffix] > b.config["max" + suffix]) invalid();
  }
}
