import {
  type EmitterSettings,
  emptyEmitter,
  normalizeEmitter,
  checkEmitter,
} from "./particles";
import type { Item } from "../scene/model";
import type { CameraComponent } from "../scene/camera";
export type Parallax = {
  factorX: number;
  factorY: number;
  offsetX: number;
  offsetY: number;
};
export type NativeProps = {
  "orbit.particles": EmitterSettings;
  "orbit.rigidbody2d": {
    dynamic: boolean;
    gravityScale: number;
    velocityX: number;
    velocityY: number;
  };
  "orbit.collider2d": {
    width: number;
    height: number;
    sensor: boolean;
    restitution: number;
    friction: number;
  };
  "orbit.parallax": Parallax;
  "orbit.camera": CameraComponent;
};
export type NativeType = keyof NativeProps;
export type NativeComponent = {
  [K in NativeType]: { type: K; enabled: boolean; properties: NativeProps[K] };
}[NativeType];
export const nativeRegistry = {
  "orbit.particles": {
    label: "Particle Emitter",
    category: "Rendering",
    defaults: emptyEmitter,
  },
  "orbit.rigidbody2d": {
    label: "Rigidbody2D",
    category: "Physics",
    defaults: { dynamic: true, gravityScale: 1, velocityX: 0, velocityY: 0 },
  },
  "orbit.collider2d": {
    label: "Collider2D",
    category: "Physics",
    defaults: {
      width: 48,
      height: 48,
      sensor: false,
      restitution: 0,
      friction: 0.5,
    },
  },
  "orbit.parallax": {
    label: "Parallax",
    category: "Rendering",
    defaults: { factorX: 1, factorY: 1, offsetX: 0, offsetY: 0 },
  },
  "orbit.camera": {
    label: "Camera",
    category: "Camera",
    defaults: { zoom: 1, offsetX: 0, offsetY: 0 },
  },
} satisfies {
  [K in NativeType]: {
    label: string;
    category: string;
    defaults: NativeProps[K];
  };
};
export const nativeTypes = Object.keys(nativeRegistry) as NativeType[];
export function makeNative(type: NativeType): NativeComponent {
  return {
    type,
    enabled: true,
    properties: structuredClone(nativeRegistry[type].defaults),
  } as NativeComponent;
}
export function nativeProps<K extends NativeType>(
  item: Item | undefined,
  type: K,
): NativeProps[K] | undefined {
  return item?.nativeComponents?.find((c) => c.type === type && c.enabled)
    ?.properties as NativeProps[K] | undefined;
}
export function checkNative(
  item: Item,
  assets?: import("../scene/model").Asset[],
) {
  const list = item.nativeComponents;
  if (list === undefined) return;
  if (!Array.isArray(list)) throw Error("Invalid native components");
  const seen = new Set();
  for (const c of list) {
    if (
      !c ||
      !nativeTypes.includes(c.type) ||
      seen.has(c.type) ||
      typeof c.enabled !== "boolean" ||
      !c.properties ||
      typeof c.properties !== "object" ||
      Array.isArray(c.properties)
    )
      throw Error("Invalid or duplicate native component");
    seen.add(c.type);
    if (c.type === "orbit.particles") {
      checkEmitter(c.properties, assets);
      continue;
    }
    if (
      c.enabled &&
      item.parent &&
      (c.type === "orbit.rigidbody2d" || c.type === "orbit.collider2d")
    )
      throw Error("Physics requires a scene root object");
    if (c.type === "orbit.rigidbody2d") {
      const p = c.properties;
      if (
        typeof p.dynamic !== "boolean" ||
        ![p.gravityScale, p.velocityX, p.velocityY].every(
          (v) => Number.isFinite(v) && Math.abs(v) <= 10000,
        ) ||
        item.tilemap
      )
        throw Error("Invalid Rigidbody2D");
      continue;
    }
    if (c.type === "orbit.collider2d") {
      const p = c.properties;
      if (
        typeof p.sensor !== "boolean" ||
        ![p.width, p.height].every(
          (v) => Number.isFinite(v) && v > 0 && v <= 10000,
        ) ||
        ![p.friction, p.restitution].every(
          (v) => Number.isFinite(v) && v >= 0 && v <= 1,
        )
      )
        throw Error("Invalid Collider2D");
      continue;
    }
    const p = c.properties;
    if (![p.offsetX, p.offsetY].every(Number.isFinite))
      throw Error("Invalid component offset");
    if (
      c.type === "orbit.parallax" &&
      ![c.properties.factorX, c.properties.factorY].every(
        (v) => Number.isFinite(v) && v >= 0 && v <= 4,
      )
    )
      throw Error("Invalid parallax factor");
    if (
      c.type === "orbit.camera" &&
      (!Number.isFinite(c.properties.zoom) ||
        c.properties.zoom < 0.1 ||
        c.properties.zoom > 10)
    )
      throw Error("Invalid camera zoom");
  }
}

export function upgradeNative(scene: import("../scene/model").Scene) {
  for (const i of [
    ...scene.items,
    ...(scene.prefabs ?? []).flatMap((p) => p.items),
  ]) {
    for (const c of i.nativeComponents ?? [])
      if (c.type === "orbit.particles")
        c.properties = normalizeEmitter(c.properties);
    if (i.camera) setCamera(i, i.camera);
    const m = i.tilemap;
    if (m && (m.parallaxX !== undefined || m.parallaxY !== undefined)) {
      if (!i.nativeComponents?.some((c) => c.type === "orbit.parallax"))
        (i.nativeComponents ??= []).push({
          type: "orbit.parallax",
          enabled: true,
          properties: {
            factorX: m.parallaxX ?? 1,
            factorY: m.parallaxY ?? 1,
            offsetX: 0,
            offsetY: 0,
          },
        });
      delete m.parallaxX;
      delete m.parallaxY;
    }
  }
}

export function cameraOf(i?: Item, includeDisabled = false) {
  const c = i?.nativeComponents?.find((c) => c.type === "orbit.camera");
  return c
    ? includeDisabled || c.enabled
      ? c.properties
      : undefined
    : i?.camera;
}
export function setCamera(i: Item, properties?: CameraComponent) {
  delete i.camera;
  if (i.nativeComponents)
    i.nativeComponents = i.nativeComponents.filter(
      (c) => c.type !== "orbit.camera",
    );
  if (properties)
    (i.nativeComponents ??= []).push({
      type: "orbit.camera",
      enabled: true,
      properties,
    });
}
