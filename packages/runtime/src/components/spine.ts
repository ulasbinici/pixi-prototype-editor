import {
  samplePose,
  rigTime,
  safePath,
  type Rig,
  type Asset,
  type Item,
} from "@orbit/core";
import { runtimePlugins } from "../plugins";
import type { SkeletonData } from "@esotericsoftware/spine-pixi-v8";
import { Container, Texture, type Renderer } from "pixi.js";
export type Resource = { data: SkeletonData; dispose: () => void };
export async function readRig(
  path: string,
  atlasFile: string,
  read: (path: string) => Promise<Uint8Array>,
) {
  if (
    !safePath(path) ||
    !/^spine\/(?:[\w-]+\/)+[\w .-]+\.atlas$/i.test(atlasFile)
  )
    throw Error("Invalid Spine file path");
  const {
    Spine,
    TextureAtlas,
    SpineTexture,
    AtlasAttachmentLoader,
    SkeletonJson,
    SkeletonBinary,
  } = await runtimePlugins.load("spine");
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

/** Pixi registers pipes at init. Attach Spine when a renderer predates the plugin. */
export function attachSpinePipe(renderer: Renderer) {
  const { SpinePipe } = runtimePlugins.get("spine");
  const pipes = renderer.renderPipes as typeof renderer.renderPipes & {
    spine?: InstanceType<typeof SpinePipe>;
  };
  if (pipes.spine) return;
  const pipe = new SpinePipe(renderer);
  pipes.spine = pipe;
  renderer.runners.destroy.add(pipe);
}

export function rigNode(data: SkeletonData, i: Item, a: Asset, debug = false) {
  const { Spine, SpineDebugRenderer } = runtimePlugins.get("spine");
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
      const pose = samplePose(
        rig.clips[s.previous.name],
        s.previous.seconds + s.mixTime * s.previous.speed,
        s.previous.mode,
      );
      const prev = node.state.setAnimation(track, s.previous.name, pose.loop);
      prev.trackTime = pose.seconds;
      node.update(0);
    }
    const current = node.state.setAnimation(track, s.name, s.loop);
    current.trackTime = s.seconds;
    if (blend) current.mixTime = s.mixTime;
    node.update(0);
  }
  show(0);
  function override(t: number, name: string, loop: boolean) {
    node.state.clearTracks();
    node.skeleton.setToSetupPose();
    node.state.setAnimation(track, name, loop).trackTime = t;
    node.update(0);
  }
  return { root, show, override };
}
