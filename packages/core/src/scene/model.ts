import type { Mode } from "../animation/playback";
export type ConfigValue =
  string | number | boolean | ConfigValue[] | { [key: string]: ConfigValue };
export type Binding = {
  component?: string;
  script: string;
  enabled: boolean;
  values: Record<string, ConfigValue>;
};
export type SoundRegion = {
  name: string;
  start: number;
  end: number;
  loop: boolean;
};
export type SoundAsset = {
  alias?: string;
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
export type Rig = {
  atlas: string;
  clips: Record<string, number>;
  skins: string[];
  x: number;
  y: number;
  width: number;
  height: number;
};
export type Region = {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotated: boolean;
  ox: number;
  oy: number;
  width: number;
  height: number;
};
export type Asset = {
  alias?: string;
  spine?: Rig;
  id: string;
  name: string;
  path: string;
  frames?: Region[];
  animations?: Record<string, string[]>;
};
export const shapes = [
  "Rectangle",
  "Rounded rectangle",
  "Circle",
  "Ellipse",
  "Polygon",
  "Star",
  "Line",
] as const;
export type Shape = (typeof shapes)[number];
export type FontAsset = {
  alias?: string;
  page?: string;
  id: string;
  name: string;
  path: string;
};
export type Cue = {
  mode?: Mode;
  clipSpeed?: number;
  skin?: string;
  time: number;
  name?: string;
  frame?: number | null;
  speed?: number;
};
export type Playback = {
  skin?: string;
  mix?: number;
  track?: number;
  name: string;
  fps: number;
  speed: number;
  start: number;
  loop: boolean;
  autoPlay: boolean;
  pingPong: boolean;
  reverse: boolean;
  initial: number;
  cues: Cue[];
};
export type Prefab = {
  folder?: string;
  id: string;
  items: Item[];
  clips: Clip[];
};
export type Item = {
  nativeComponents?: import("../components/native").NativeComponent[];
  tilemap?: import("./tilemap").Tilemap;
  camera?: import("./camera").CameraComponent;
  ropeStart?: number;
  ropeEnd?: number;
  ropeProgress?: number;
  rope?: import("../mesh/rope").Rope;
  motion?: import("../animation/path").Motion;
  prefab?: { id: string; key: string; instance: string };
  components?: Binding[];
  playback?: Playback;
  bitmap?: boolean;
  text?: string;
  font?: string;
  fontSize?: number;
  letterSpacing?: number;
  lineHeight?: number;
  bold?: boolean;
  italic?: boolean;
  align?: "left" | "center" | "right";
  shadow?: boolean;
  wrap?: number;
  shape?: Shape;
  width?: number;
  height?: number;
  radius?: number;
  sides?: number;
  fill?: string;
  filled?: boolean;
  fillAlpha?: number;
  stroke?: string;
  strokeWidth?: number;
  strokeAlign?: number;
  stretchX?: number;
  stretchY?: number;
  pivotX?: number;
  pivotY?: number;
  skewX?: number;
  frame?: string;
  group?: boolean;
  parent?: string;
  layer?: string;
  keyed?: Field[];
  id: string;
  name: string;
  asset: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  alpha: number;
  anchorX: number;
  anchorY: number;
  tint: string;
  blend: "normal" | "add" | "multiply" | "screen";
  visible: boolean;
  locked: boolean;
};
export type Field =
  | "ropeStart"
  | "ropeEnd"
  | "ropeProgress"
  | "fontSize"
  | "letterSpacing"
  | "x"
  | "y"
  | "scale"
  | "rotation"
  | "alpha"
  | "width"
  | "height"
  | "radius"
  | "strokeWidth"
  | "fillAlpha";
export type Clip = {
  id: string;
  target: string;
  field: Field;
  to: number;
  start: number;
  duration: number;
  ease: string;
};
export type Scene = {
  activeCamera?: string;
  /** Legacy v0.9.0 scene camera. */
  camera?: import("./camera").Camera2D;
  prefabs?: Prefab[];
  sounds?: SoundAsset[];
  audioClips?: SoundClip[];
  fonts?: FontAsset[];
  layers?: { id: string; name: string }[];
  version: 1;
  name: string;
  width: number;
  height: number;
  background: string;
  assets: Asset[];
  items: Item[];
  clips: Clip[];
};
export const fields: Field[] = ["x", "y", "scale", "rotation", "alpha"];
export function channels(i?: Item): Field[] {
  const result = [...fields];
  if (i?.rope) result.push("ropeProgress", "ropeStart", "ropeEnd");
  if (i?.shape) {
    result.push("width");
    if (i.shape !== "Circle" && i.shape !== "Line") result.push("height");
    if (i.shape === "Rounded rectangle") result.push("radius");
    if (i.shape !== "Line") result.push("fillAlpha");
    result.push("strokeWidth");
  }
  if (i?.text !== undefined) {
    result.push("fontSize", "letterSpacing");
    if (!i.bitmap) result.push("strokeWidth");
  }
  return result;
}
