import { AudioPlayer, decodeAudio, type AudioData } from "./audio";
import { readRig, rigNode, type Resource } from "./spine";
import {
  sequenceAt,
  duration,
  tree,
  geometry,
  validateRegions,
  resolveSheets,
  check,
  type Scene,
  type Item,
  type Region,
  type FontAsset,
} from "@orbit/core";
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
export async function loadScene(url: string, assetBase?: string) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Cannot load scene");
  const scene: Scene = await response.json();
  await resolveSheets(scene, async (path) => {
    const res = await fetch(new URL(path, assetBase ?? response.url));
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
      const res = await fetch(new URL(f.path, assetBase ?? response.url));
      if (!res.ok) throw Error("Missing " + f.path);
      const page = f.page
        ? await fetch(new URL(f.page, assetBase ?? response.url))
        : null;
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
          const r = await fetch(new URL(path, assetBase ?? response.url));
          if (!r.ok) throw Error("Missing " + path);
          return new Uint8Array(await r.arrayBuffer());
        });
        rigs.set(a.id, res);
        a.spine = res.rig;
        return;
      }
      const image = new Image();
      image.src = new URL(a.path, assetBase ?? response.url).href;
      await image.decode();
      textures.set(a.id, Texture.from(image));
    }),
  );
  const bank = new Map<string, AudioData>();
  for (const asset of scene.sounds ?? []) {
    const res = await fetch(new URL(asset.path, assetBase ?? response.url));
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
