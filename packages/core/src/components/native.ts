import type { Item } from "../scene/model";
import type { CameraComponent } from "../scene/camera";
export type Parallax = {
  factorX: number;
  factorY: number;
  offsetX: number;
  offsetY: number;
};
export type NativeProps = {
  "orbit.parallax": Parallax;
  "orbit.camera": CameraComponent;
};
export type NativeType = keyof NativeProps;
export type NativeComponent = {
  [K in NativeType]: { type: K; enabled: boolean; properties: NativeProps[K] };
}[NativeType];
export const nativeRegistry = {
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
    properties: { ...nativeRegistry[type].defaults },
  } as NativeComponent;
}
export function nativeProps<K extends NativeType>(
  item: Item | undefined,
  type: K,
): NativeProps[K] | undefined {
  return item?.nativeComponents?.find((c) => c.type === type && c.enabled)
    ?.properties as NativeProps[K] | undefined;
}
export function checkNative(item: Item) {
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
