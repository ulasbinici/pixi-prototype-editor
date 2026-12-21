import {
  Spine,
  SpineDebugRenderer,
  TextureAtlas,
  SpineTexture,
  AtlasAttachmentLoader,
  SkeletonJson,
  SkeletonBinary,
  type SkeletonData,
} from "@esotericsoftware/spine-pixi-v8";
import { Container, Texture } from "pixi.js";
import type { Asset, Item, Playback } from "./runtime";

export type Rig = {
  atlas: string;
  clips: Record<string, number>;
  skins: string[];
  x: number;
  y: number;
  width: number;
  height: number;
};
export type Resource = { data: SkeletonData; dispose: () => void };
export const safePath = (path: string) =>
  /^spine\/[\w-]+\/[\w .-]+\.(json|skel)$/i.test(path);
export async function readRig(
  path: string,
  atlasFile: string,
  read: (path: string) => Promise<Uint8Array>,
) {
  if (!safePath(path) || !/^spine\/[\w-]+\/[\w .-]+\.atlas$/i.test(atlasFile))
    throw Error("Invalid Spine file path");
  const decode = new TextDecoder(),
    raw = await read(path),
    atlas = new TextureAtlas(decode.decode(await read(atlasFile)));
  const textures: Texture[] = [];
  function dispose() {
    for (const t of textures) t.destroy(true);
  }
  try {
    for (const page of atlas.pages) {
      if (!/^[\w .-]+\.(png|webp)$/i.test(page.name))
        throw Error("Unsupported Spine page: " + page.name);
      const bytes = await read(
        atlasFile.slice(0, atlasFile.lastIndexOf("/") + 1) + page.name,
      );
      const img = new Image(),
        url = URL.createObjectURL(new Blob([new Uint8Array(bytes)]));
      try {
        img.src = url;
        await img.decode();
      } finally {
        URL.revokeObjectURL(url);
      }
      const tex = Texture.from(img, true);
      textures.push(tex);
      tex.source.alphaMode = page.pma
        ? "premultiplied-alpha"
        : "premultiply-alpha-on-upload";
      page.setTexture(SpineTexture.from(tex.source));
    }
    const loader = new AtlasAttachmentLoader(atlas);
    const binary = /\.skel$/i.test(path);
    const json = binary ? null : JSON.parse(decode.decode(raw));
    const version = binary
      ? decode.decode(raw.slice(9, 25))
      : json.skeleton?.spine;
    if (!version?.startsWith("4.2."))
      throw Error("Please export this skeleton with Spine 4.2");
    const data = binary
      ? new SkeletonBinary(loader).readSkeletonData(raw)
      : new SkeletonJson(loader).readSkeletonData(json);
    if (!data.animations.length) throw Error("Spine file has no animations");
    const sample = new Spine({ skeletonData: data, autoUpdate: false });
    sample.state.setAnimation(
      0,
      data.findAnimation("idle")?.name ?? data.animations[0].name,
      true,
    );
    sample.update(0);
    const b = sample.skeleton.getBoundsRect();
    sample.destroy();
    const valid =
      Number.isFinite(b.width + b.height) && b.width > 0 && b.height > 0;
    const rig: Rig = {
      atlas: atlasFile,
      clips: Object.fromEntries(
        data.animations.map((c) => [c.name, c.duration]),
      ),
      skins: data.skins.map((s) => s.name),
      x: valid ? b.x : -100,
      y: valid ? b.y : -100,
      width: valid ? b.width : 200,
      height: valid ? b.height : 200,
    };
    return { rig, data, dispose };
  } catch (e) {
    dispose();
    throw e;
  }
}

export function rigTime(rig: Rig, p: Playback, time: number) {
  let name = p.name,
    skin = p.skin,
    speed = p.speed,
    cursor = p.start,
    seconds = 0,
    active = p.autoPlay;
  let previous: { name: string; seconds: number } | undefined,
    transition = 0;
  for (const c of p.cues) {
    if (c.time > time) break;
    if (active) seconds += Math.max(0, c.time - cursor) * speed;
    cursor = Math.max(c.time, cursor);
    if (c.name !== undefined) {
      previous = { name, seconds };
      name = c.name;
      seconds = 0;
      cursor = transition = c.time;
      active = true;
    }
    if (c.skin !== undefined) skin = c.skin;
    if (c.speed !== undefined) speed = c.speed;
  }
  const duration = rig.clips[name];
  const end =
    cursor +
    (active
      ? (p.loop && duration
          ? duration - (seconds % duration)
          : Math.max(0, duration - seconds)) / speed
      : 0);
  if (active && Number.isFinite(time))
    seconds += Math.max(0, time - cursor) * speed;
  return {
    name,
    skin,
    speed,
    seconds,
    previous,
    mixTime: time - transition,
    end,
    held: !active,
    frame: 0,
    frames: [] as string[],
    key: "",
  };
}
export function rigNode(data: SkeletonData, i: Item, a: Asset, debug = false) {
  const p = i.playback!,
    rig = a.spine!,
    root = new Container();
  const node = root.addChild(
    new Spine({ skeletonData: data, autoUpdate: false }),
  );
  node.position.set(
    -rig.x - i.anchorX * rig.width,
    -rig.y - i.anchorY * rig.height,
  );
  if (debug) {
    const d = new SpineDebugRenderer();
    d.drawBones = d.drawBoundingBoxes = true;
    d.drawMeshTriangles =
      d.drawMeshHull =
      d.drawPaths =
      d.drawRegionAttachments =
      d.drawClipping =
        false;
    node.debug = d;
  }
  const track = p.track ?? 0;
  node.state.data.defaultMix = p.mix ?? 0;
  function show(t: number) {
    const s = rigTime(rig, p, t);
    node.state.clearTracks();
    if (s.skin && node.skeleton.skin?.name !== s.skin)
      node.skeleton.setSkinByName(s.skin);
    node.skeleton.setToSetupPose();
    const blend = s.previous && s.mixTime < (p.mix ?? 0);
    if (blend && s.previous) {
      const prev = node.state.setAnimation(track, s.previous.name, p.loop);
      prev.trackTime = s.previous.seconds + s.mixTime * s.speed;
      node.update(0);
    }
    const current = node.state.setAnimation(track, s.name, p.loop);
    current.trackTime = s.seconds;
    if (blend) current.mixTime = s.mixTime;
    node.update(0);
  }
  show(0);
  return { root, show };
}
