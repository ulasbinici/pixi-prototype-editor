import {
  AudioPlayer,
  checkSounds,
  clipLength,
  decodeAudio,
  parseRegions,
  type SoundAsset,
  type SoundClip,
  type AudioData,
} from "./audio";
import { modes, playbackMode, type Mode } from "./playback";
import {
  readRig,
  rigTime,
  rigNode,
  safePath,
  type Rig,
  type Resource,
} from "./spine";
import {
  AnimatedSprite,
  BitmapText,
  BitmapFont,
  bitmapFontTextParser,
  Cache,
  Text,
  Graphics,
  Rectangle,
  Container,
  RenderLayer,
  Sprite,
  Texture,
} from "pixi.js";
import { gsap } from "gsap";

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
  spine?: Rig;
  id: string;
  name: string;
  path: string;
  frames?: Region[];
  animations?: Record<string, string[]>;
};
export function validateRegions(
  frames: Region[],
  width = Infinity,
  height = Infinity,
) {
  const names = new Set<string>();
  if (!Array.isArray(frames) || !frames.length)
    throw Error("Empty sprite sheet");
  for (const f of frames) {
    if (
      typeof f.name !== "string" ||
      !f.name ||
      names.has(f.name) ||
      ![f.x, f.y, f.w, f.h, f.ox, f.oy, f.width, f.height].every(
        Number.isSafeInteger,
      ) ||
      Math.min(f.x, f.y, f.ox, f.oy) < 0 ||
      Math.min(f.w, f.h) < 1 ||
      f.ox + f.w > f.width ||
      f.oy + f.h > f.height ||
      f.x + (f.rotated ? f.h : f.w) > width ||
      f.y + (f.rotated ? f.w : f.h) > height
    )
      throw Error("Invalid or duplicate atlas frame: " + f.name);
    names.add(f.name);
  }
}
function regionTexture(sheet: Texture, f: Region) {
  return new Texture({
    source: sheet.source,
    label: f.name,
    frame: new Rectangle(
      f.x,
      f.y,
      f.rotated ? f.h : f.w,
      f.rotated ? f.w : f.h,
    ),
    orig: new Rectangle(0, 0, f.width, f.height),
    trim: new Rectangle(f.ox, f.oy, f.w, f.h),
    rotate: f.rotated ? 2 : 0,
  });
}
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
export function playback(name: string): Playback {
  return {
    name,
    fps: 12,
    speed: 1,
    start: 0,
    loop: true,
    autoPlay: true,
    pingPong: false,
    reverse: false,
    initial: 0,
    cues: [],
  };
}
export function validateAnimations(a: Asset) {
  if (a.animations === undefined) return;
  const names = new Set(a.frames?.map((f) => f.name));
  if (
    !a.animations ||
    typeof a.animations !== "object" ||
    Array.isArray(a.animations)
  )
    throw Error("Invalid animations");
  for (const [key, list] of Object.entries(a.animations)) {
    if (
      !key.trim() ||
      !Array.isArray(list) ||
      !list.length ||
      list.some((n) => !names.has(n))
    )
      throw Error("Invalid frame sequence: " + key);
  }
}
export function sequenceAt(a: Asset, p: Playback, t: number) {
  if (a.spine) return rigTime(a.spine, p, t);
  let name = p.name,
    speed = p.speed,
    cursor = p.start,
    elapsed = 0;
  let mode = playbackMode(p),
    trackSpeed = p.speed;
  let hold: number | undefined = p.autoPlay ? undefined : p.initial;
  // Integrate elapsed frames between keys. Speed alone never resets the phase.
  for (const c of p.cues) {
    if (c.time > t) break;
    if (hold === undefined)
      elapsed += Math.max(0, c.time - cursor) * p.fps * speed;
    cursor = Math.max(cursor, c.time);
    if (c.name !== undefined) {
      name = c.name;
      mode = playbackMode(p, c.mode);
      speed = c.clipSpeed ?? trackSpeed;
      elapsed = 0;
      hold = undefined;
      cursor = c.time;
    }
    if (c.speed !== undefined) speed = trackSpeed = c.speed;
    if (c.frame !== undefined) {
      hold = c.frame ?? undefined;
      if (hold !== undefined) {
        const last = a.animations![name].length - 1;
        hold = Math.min(hold, last);
        elapsed = p.reverse ? last - hold : hold;
      }
    }
  }
  const frames = a.animations![name],
    n = frames.length,
    period = mode.pingPong && n > 1 ? 2 * n - 2 : n;
  const step = Math.floor(
    elapsed +
      (Number.isFinite(t) ? Math.max(0, t - cursor) * p.fps * speed : 0) +
      1e-7,
  );
  const phase = mode.loop
    ? step % period
    : Math.min(step, mode.pingPong ? period : n - 1);
  const index = phase < n ? phase : period - phase;
  const frame =
    hold === undefined
      ? p.reverse
        ? n - 1 - index
        : index
      : Math.min(n - 1, hold);
  return {
    name,
    skin: undefined,
    frames,
    frame,
    key: frames[frame],
    speed,
    held: hold !== undefined,
    end:
      cursor +
      (hold === undefined
        ? (mode.loop
            ? period - (elapsed % period)
            : Math.max(0, period - elapsed)) /
          (speed * p.fps)
        : 0),
  };
}
export function duration(s: Scene) {
  let end = Math.max(
    0,
    ...(s.audioClips ?? []).map((c) => c.start + clipLength(s, c)),
    ...s.clips.map((c) => c.start + c.duration),
  );
  for (const i of s.items)
    if (i.playback) {
      const p = i.playback;
      end = Math.max(
        end,
        sequenceAt(
          s.assets.find((a) => a.id === i.asset)!,
          p,
          Infinity,
        ).end,
      );
    }
  return end;
}
export type Item = {
  components?: import("./scripts/model").Binding[];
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
export function makeText(i: Item) {
  if (i.bitmap)
    return new BitmapText({
      text: i.text,
      style: {
        fontFamily: i.font,
        fontSize: i.fontSize,
        letterSpacing: i.letterSpacing,
        align: i.align,
        lineHeight: i.lineHeight || 0,
        wordWrap: !!i.wrap,
        wordWrapWidth: i.wrap || 500,
      },
    });
  return new Text({
    text: i.text,
    style: {
      fontFamily: i.font ?? "Arial",
      fontSize: i.fontSize ?? 64,
      letterSpacing: i.letterSpacing ?? 0,
      fill: i.fill ?? "#ffffff",
      fontWeight: i.bold ? "bold" : "normal",
      fontStyle: i.italic ? "italic" : "normal",
      align: i.align,
      lineHeight: i.lineHeight || 0,
      wordWrap: !!i.wrap,
      wordWrapWidth: i.wrap || 500,
      breakWords: true,
      stroke: { color: i.stroke ?? "#151632", width: i.strokeWidth ?? 0 },
      dropShadow: i.shadow
        ? { color: "#000000", distance: 6, blur: 4, alpha: 0.65 }
        : false,
    },
  });
}
export function readBitmap(bytes: Uint8Array) {
  const data = bitmapFontTextParser.parse(
    new TextDecoder().decode(bytes).trim(),
  );
  if (
    data.pages.length !== 1 ||
    !data.pages[0]?.file ||
    !Object.keys(data.chars).length
  )
    throw Error("Choose a single-page BMFont text file");
  return data;
}
export async function installFont(
  f: FontAsset,
  bytes: Uint8Array,
  page?: Uint8Array,
) {
  if (f.page) {
    if (!page) throw Error("Missing " + f.page);
    const data = readBitmap(bytes);
    const img = new Image();
    const url = URL.createObjectURL(new Blob([new Uint8Array(page)]));
    try {
      img.src = url;
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
    const font = new BitmapFont({ data, textures: [Texture.from(img)] });
    const key = f.id + "-bitmap";
    if (Cache.has(key)) Cache.remove(key);
    Cache.set(key, font);
    return () => {
      if (Cache.has(key) && Cache.get(key) === font) Cache.remove(key);
      font.destroy();
    };
  }
  const face = new FontFace(f.id, new Uint8Array(bytes).buffer);
  await face.load();
  document.fonts.add(face);
  return () => document.fonts.delete(face);
}
export function geometry(i: Item) {
  const w = Math.max(1, i.width ?? 1);
  return [
    w,
    i.shape === "Line"
      ? Math.max(1, i.strokeWidth ?? 1)
      : i.shape === "Circle"
        ? w
        : Math.max(1, i.height ?? 1),
  ];
}
function drawShape(g: Graphics, i: Item) {
  const [w, h] = geometry(i),
    x = -i.anchorX * w,
    y = -i.anchorY * h;
  const cx = x + w / 2,
    cy = y + h / 2;
  g.clear();
  switch (i.shape) {
    case "Line":
      g.moveTo(x, cy).lineTo(x + w, cy);
      break;
    case "Rectangle":
      g.rect(x, y, w, h);
      break;
    case "Rounded rectangle":
      g.roundRect(
        x,
        y,
        w,
        h,
        Math.max(0, Math.min(i.radius ?? 0, w / 2, h / 2)),
      );
      break;
    case "Circle":
    case "Ellipse":
      g.ellipse(cx, cy, w / 2, h / 2);
      break;
    default: {
      const star = i.shape === "Star",
        count =
          Math.max(3, Math.min(32, Math.round(i.sides ?? 5))) * (star ? 2 : 1);
      const points = [];
      for (let j = 0; j < count; j++) {
        const angle = (2 * Math.PI * j) / count - Math.PI / 2,
          ratio = star && j % 2 ? 0.46 : 1;
        points.push(
          cx + ((Math.cos(angle) * w) / 2) * ratio,
          cy + ((Math.sin(angle) * h) / 2) * ratio,
        );
      }
      g.poly(points, true);
    }
  }
  if (i.filled && i.shape !== "Line")
    g.fill({
      color: i.fill,
      alpha: Math.min(1, Math.max(0, i.fillAlpha ?? 1)),
    });
  if (i.strokeWidth && i.strokeWidth > 0)
    g.stroke({
      width: i.strokeWidth,
      color: i.stroke,
      alignment: i.strokeAlign,
    });
}
export function tree(s: Scene, collapsed: string[] = [], front = false) {
  const children = new Map<string | undefined, Item[]>();
  for (const i of s.items) {
    if (!children.has(i.parent)) children.set(i.parent, []);
    children.get(i.parent)!.push(i);
  }
  const rows: { item: Item; depth: number }[] = [];
  function visit(parent?: string, depth = 0) {
    const siblings = children.get(parent) ?? [];
    for (const item of front ? [...siblings].reverse() : siblings) {
      rows.push({ item, depth });
      if (item.group && !collapsed.includes(item.id)) visit(item.id, depth + 1);
    }
  }
  visit();
  return rows;
}
export function check(s: Scene) {
  checkSounds(s);
  for (const item of s.items) {
    if (item.components === undefined) continue;
    if (
      !Array.isArray(item.components) ||
      item.components.some(
        (b) =>
          !b ||
          typeof b.script !== "string" ||
          !/^[A-Za-z_]\w*\.ts$/.test(b.script) ||
          typeof b.enabled !== "boolean" ||
          !b.values ||
          typeof b.values !== "object" ||
          Array.isArray(b.values) ||
          Object.values(b.values).some(
            (v) =>
              typeof v !== "string" &&
              typeof v !== "boolean" &&
              !Number.isFinite(v),
          ),
      )
    )
      throw Error("Invalid components on " + item.name);
  }
  for (const a of s.assets) validateAnimations(a);
  for (const i of s.items)
    if (i.playback) {
      const p = i.playback,
        asset = s.assets.find((a) => a.id === i.asset),
        rig = asset?.spine,
        anim = rig?.clips ?? asset?.animations;
      const valid = (name: string) => anim && Object.hasOwn(anim, name);
      if (
        !valid(p.name) ||
        (rig &&
          (!Number.isFinite(p.mix ?? 0) ||
            (p.mix ?? 0) < 0 ||
            !Number.isInteger(p.track ?? 0) ||
            (p.track ?? 0) < 0 ||
            (p.track ?? 0) > 31)) ||
        (p.skin !== undefined && !rig?.skins.includes(p.skin)) ||
        !Number.isFinite(p.fps) ||
        p.fps <= 0 ||
        !Number.isFinite(p.speed) ||
        p.speed <= 0 ||
        !Number.isFinite(p.start) ||
        p.start < 0 ||
        !Number.isInteger(p.initial) ||
        p.initial < 0 ||
        p.cues.some(
          (c, j) =>
            (c.name === undefined &&
              c.speed === undefined &&
              c.skin === undefined &&
              c.frame === undefined) ||
            (c.skin !== undefined && !rig?.skins.includes(c.skin)) ||
            (rig && c.frame !== undefined) ||
            (c.name !== undefined && !valid(c.name)) ||
            (c.mode !== undefined &&
              (!c.name || !Object.hasOwn(modes, c.mode))) ||
            (c.clipSpeed !== undefined &&
              (!c.name || !Number.isFinite(c.clipSpeed) || c.clipSpeed <= 0)) ||
            (c.speed !== undefined &&
              (!Number.isFinite(c.speed) || c.speed <= 0)) ||
            !Number.isFinite(c.time) ||
            c.time < 0 ||
            (j > 0 && p.cues[j - 1].time >= c.time) ||
            (c.frame != null && (!Number.isInteger(c.frame) || c.frame < 0)),
        )
      )
        throw Error("Invalid animated sprite");
    }
  for (const a of s.assets) if (a.frames) validateRegions(a.frames);
  const ids = new Set(s.items.map((i) => i.id));
  const layers = new Set(s.layers?.map((l) => l.id));
  if (
    ids.size !== s.items.length ||
    tree(s).length !== s.items.length ||
    layers.size !== (s.layers?.length ?? 0) ||
    s.items.some(
      (i) => !i.id || (i.layer !== undefined && !layers.has(i.layer)),
    )
  )
    throw Error("Invalid hierarchy or render layer");
  if (
    s.version !== 1 ||
    ![s.width, s.height].every(
      (n) => Number.isInteger(n) && n > 0 && n <= 4096,
    ) ||
    ids.size !== s.items.length ||
    new Set(s.assets.map((a) => a.id)).size !== s.assets.length ||
    s.assets.some((a) =>
      a.spine
        ? !safePath(a.path)
        : !/^assets\/[\w.-]+\.(png|webp)$/i.test(a.path),
    ) ||
    s.items.some(
      (i) =>
        (!i.group &&
          !i.shape &&
          i.text === undefined &&
          !s.assets.some(
            (a) =>
              a.id === i.asset &&
              (!a.spine || !!i.playback) &&
              (a.frames
                ? a.frames.some((f) => f.name === i.frame)
                : i.frame === undefined),
          )) ||
        ![
          i.stretchX ?? 1,
          i.stretchY ?? 1,
          i.skewX ?? 0,
          i.pivotX ?? 0,
          i.pivotY ?? 0,
          i.x,
          i.y,
          i.scale,
          i.rotation,
          i.alpha,
          i.anchorX,
          i.anchorY,
        ].every(Number.isFinite),
    ) ||
    s.clips.some(
      (c) =>
        !ids.has(c.target) ||
        !channels(s.items.find((i) => i.id === c.target)).includes(c.field) ||
        ![c.start, c.duration, c.to].every(Number.isFinite) ||
        c.duration <= 0 ||
        c.start < 0,
    )
  )
    throw Error("Invalid scene or unsupported version");
  for (const c of s.clips)
    if (
      s.clips.some(
        (b) =>
          b !== c &&
          c.target === b.target &&
          c.field === b.field &&
          c.start < b.start + b.duration - 1e-7 &&
          b.start < c.start + c.duration - 1e-7,
      )
    )
      throw Error("Clips on the same property cannot overlap");
}
export function pose(p: Container, i: Item) {
  if (p instanceof Graphics) drawShape(p, i);
  p.position.set(i.x, i.y);
  p.scale.set(i.scale * (i.stretchX ?? 1), i.scale * (i.stretchY ?? 1));
  p.skew.set(i.skewX ?? 0, 0);
  p.pivot.set(i.pivotX ?? 0, i.pivotY ?? 0);
  p.angle = i.rotation;
  p.alpha = i.alpha;
  if (p instanceof Text) {
    p.style.fontSize = Math.max(1, i.fontSize ?? 64);
    p.style.letterSpacing = i.letterSpacing ?? 0;
    p.style.stroke = {
      color: i.stroke ?? "#191438",
      width: Math.max(0, i.strokeWidth ?? 0),
    };
  }
  if (p instanceof BitmapText) {
    p.style.fontSize = Math.max(1, i.fontSize ?? 64);
    p.style.letterSpacing = i.letterSpacing ?? 0;
  }
  if (p instanceof Sprite || p instanceof Text || p instanceof BitmapText)
    p.anchor.set(i.anchorX, i.anchorY);
  p.tint = i.tint;
  p.blendMode = i.blend;
  p.visible = i.visible;
}
export function player(
  s: Scene,
  textures: Map<string, Texture>,
  rigs = new Map<string, Resource>(),
  debug?: string,
) {
  check(s);
  const regions = new Map<string, Map<string, Texture>>();
  for (const a of s.assets)
    if (a.frames) {
      const base = textures.get(a.id)!;
      validateRegions(a.frames, base.width, base.height);
      regions.set(a.id, new Map());
    }
  const container = new Container();
  const sprites = new Map<string, Sprite>();
  const timeline = gsap.timeline({ paused: true });
  const states = new Map<string, Item>();
  const nodes = new Map<string, Container>();
  const layers = new Map(s.layers?.map((l) => [l.id, new RenderLayer()]));
  const animations = new Map<string, (t: number) => void>();
  const overrides = new Map<
    string,
    (t: number, name: string, loop: boolean) => void
  >();
  for (const { item: i } of tree(s)) {
    const parent = i.parent ? nodes.get(i.parent)! : container;
    let texture = textures.get(i.asset);
    const atlas = s.assets.find((a) => a.id === i.asset);
    function frameTexture(name: string) {
      const cache = regions.get(i.asset)!;
      if (!cache.has(name))
        cache.set(
          name,
          regionTexture(
            textures.get(i.asset)!,
            atlas!.frames!.find((f) => f.name === name)!,
          ),
        );
      return cache.get(name)!;
    }
    if (i.frame && texture) texture = frameTexture(i.frame);
    let animated: AnimatedSprite | undefined;
    let skeleton: Container | undefined;
    if (atlas?.spine) {
      const rig = rigNode(rigs.get(i.asset)!.data, i, atlas, i.id === debug);
      skeleton = rig.root;
      animations.set(i.id, rig.show);
      overrides.set(i.id, rig.override);
    } else if (i.playback && atlas) {
      const settings = i.playback,
        first = sequenceAt(atlas, settings, 0);
      let active = first.name;
      const node = new AnimatedSprite(first.frames.map(frameTexture), false);
      animated = node;
      const show = (time: number) => {
        const state = sequenceAt(atlas, settings, time);
        if (active !== state.name) {
          active = state.name;
          node.textures = state.frames.map(frameTexture);
        }
        node.gotoAndStop(state.frame);
      };
      show(0);
      animations.set(i.id, show);
    }
    if (!i.group && !i.shape && i.text === undefined && !texture && !skeleton)
      throw Error("Missing texture: " + i.name);
    const p = parent.addChild(
      i.group
        ? new Container()
        : i.shape
          ? new Graphics()
          : i.text !== undefined
            ? makeText(i)
            : (skeleton ?? animated ?? new Sprite(texture!)),
    );
    pose(p, i);
    nodes.set(i.id, p);
    if (p instanceof Sprite) sprites.set(i.id, p);
    if (i.layer) layers.get(i.layer)!.attach(p);
    states.set(i.id, { ...i });
  }
  for (const layer of layers.values()) container.addChild(layer);
  for (const c of [...s.clips].sort((a, b) => a.start - b.start)) {
    timeline.to(
      states.get(c.target)!,
      { [c.field]: c.to, duration: c.duration, ease: c.ease },
      c.start,
    );
  }
  const end = duration(s);
  if (end > timeline.duration())
    timeline.to({ t: 0 }, { t: 1, duration: end }, 0);
  function sync(t = timeline.time()) {
    for (const show of animations.values()) show(t);
    states.forEach((v, id) => pose(nodes.get(id)!, v));
  }
  timeline.eventCallback("onUpdate", sync);
  return {
    container,
    sprites,
    nodes,
    overrides,
    layers,
    timeline,
    seek(t: number, solo?: string, soloTime = 0) {
      timeline.time(t);
      sync(t);
      if (solo) animations.get(solo)?.(soloTime);
    },
    destroy() {
      timeline.kill();
      for (const layer of layers.values()) layer.detachAll();
      container.destroy({ children: true });
      for (const frames of regions.values())
        for (const t of frames.values()) t.destroy(false);
    },
  };
}
export function parseFrames(data: { frames: Record<string, any> | any[] }) {
  const frames: Region[] = Object.entries<any>(data.frames).map(([key, v]) => {
    const { x, y, w, h } = v.frame;
    const trim = v.trimmed !== false;
    return {
      name: Array.isArray(data.frames) ? v.filename : key,
      x,
      y,
      w,
      h,
      rotated: !!v.rotated,
      ox: trim ? (v.spriteSourceSize?.x ?? 0) : 0,
      oy: trim ? (v.spriteSourceSize?.y ?? 0) : 0,
      width: trim ? (v.sourceSize?.w ?? w) : w,
      height: trim ? (v.sourceSize?.h ?? h) : h,
    };
  });

  return frames;
}

export function atlasJSON(a: Asset, file: string) {
  const frames = Object.fromEntries(
    a.frames!.map((f) => [
      f.name,
      {
        frame: { x: f.x, y: f.y, w: f.w, h: f.h },
        rotated: f.rotated,
        trimmed: f.width !== f.w || f.height !== f.h,
        spriteSourceSize: { x: f.ox, y: f.oy, w: f.w, h: f.h },
        sourceSize: { w: f.width, h: f.height },
      },
    ]),
  );

  return JSON.stringify(
    { frames, animations: a.animations, meta: { image: file, scale: "1" } },
    null,
    2,
  );
}

// Resolve external sheets before validation. Legacy v1 scenes already contain frames.
export async function resolveSheets(
  scene: Scene,
  read: (path: string) => Promise<string>,
) {
  await Promise.all(
    scene.assets.map(async (a) => {
      if (!/^assets\/[\w.-]+\.json$/i.test(a.path)) return;
      const sheet = JSON.parse(await read(a.path));
      const file = sheet.meta?.image;
      if (
        typeof file !== "string" ||
        !/^([\w.-]+)\.(png|webp)$/i.test(file) ||
        !sheet.frames
      )
        throw Error("Invalid atlas: " + a.path);
      a.frames = parseFrames(sheet);
      a.animations = sheet.animations;
      a.path = "assets/" + file;
    }),
  );
  for (const a of scene.sounds ?? []) {
    if (a.map && !/^audio\/[\w-]+\.json$/.test(a.map))
      throw Error("Invalid audio map path");
    a.regions = parseRegions(
      a.map ? new TextEncoder().encode(await read(a.map)) : undefined,
      a.duration,
    );
  }
  check(scene);
}
export async function loadScene(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Cannot load scene");
  const scene: Scene = await response.json();
  await resolveSheets(scene, async (path) => {
    const res = await fetch(new URL(path, response.url));
    if (!res.ok) throw Error("Missing " + path);
    return res.text();
  });
  const release = await Promise.all(
    (scene.fonts ?? []).map(async (f) => {
      if (
        !/^fonts\/(?:[\w-]+\/)?[\w-]+\.(ttf|otf|woff2?|fnt)$/i.test(f.path) ||
        (f.page && !/^fonts\/(?:[\w-]+\/)?[\w-]+\.png$/i.test(f.page))
      )
        throw Error("Invalid font path");
      const res = await fetch(new URL(f.path, response.url));
      if (!res.ok) throw Error("Missing " + f.path);
      const page = f.page ? await fetch(new URL(f.page, response.url)) : null;
      if (page && !page.ok) throw Error("Missing " + f.page);
      return installFont(
        f,
        new Uint8Array(await res.arrayBuffer()),
        page ? new Uint8Array(await page.arrayBuffer()) : undefined,
      );
    }),
  );
  const rigs = new Map<string, Resource>();
  const textures = new Map<string, Texture>();
  await Promise.all(
    scene.assets.map(async (a) => {
      if (a.spine) {
        const res = await readRig(a.path, a.spine.atlas, async (path) => {
          const r = await fetch(new URL(path, response.url));
          if (!r.ok) throw Error("Missing " + path);
          return new Uint8Array(await r.arrayBuffer());
        });
        rigs.set(a.id, res);
        a.spine = res.rig;
        return;
      }
      const image = new Image();
      image.src = new URL(a.path, response.url).href;
      await image.decode();
      textures.set(a.id, Texture.from(image));
    }),
  );
  const bank = new Map<string, AudioData>();
  for (const asset of scene.sounds ?? []) {
    const res = await fetch(new URL(asset.path, response.url));
    if (!res.ok) throw Error("Missing " + asset.path);
    bank.set(
      asset.id,
      await decodeAudio(new Uint8Array(await res.arrayBuffer())),
    );
  }
  const audio = new AudioPlayer();
  const view = player(scene, textures, rigs);
  view.timeline.eventCallback("onComplete", () => audio.stop());
  return {
    ...view,
    scene,
    play() {
      if (view.timeline.time() >= view.timeline.duration()) view.seek(0);
      view.timeline.play();
      return audio.play(scene, bank, view.timeline.time());
    },
    pause() {
      view.timeline.pause();
      audio.stop();
    },
    stop() {
      view.timeline.pause();
      audio.stop();
      view.seek(0);
    },
    seek(t: number) {
      view.timeline.pause();
      audio.stop();
      view.seek(t);
    },
    destroy() {
      audio.stop();
      bank.clear();
      view.destroy();
      rigs.forEach((r) => r.dispose());
      release.forEach((fn) => fn());
      textures.forEach((t) => t.destroy(true));
    },
  };
}
