import { createEmitter } from "../components/particles";
import { nativeProps } from "@orbit/core";
import { createPhysics } from "../components/physics";
import { usesModule } from "@orbit/core";
import { mountComponents } from "../components/native";
import { cameraOf } from "@orbit/core";
import { renderTiles } from "../components/tilemap";
import {
  activeCamera,
  cameraPose,
  type Parallax,
  upgradeNative,
} from "@orbit/core";
import { createRope } from "../components/rope";
import { motionPose } from "../animation/path";
import { rigNode, type Resource } from "../components/spine";
import {
  sequenceAt,
  tree,
  validateRegions,
  check,
  type Scene,
  type Item,
} from "@orbit/core";
import {
  AnimatedSprite,
  Graphics,
  Container,
  RenderLayer,
  Sprite,
  Texture,
} from "pixi.js";
import { regionTexture } from "../assets/texture";
import { makeText } from "../components/text";
import { pose } from "../renderer/pose";
import { createTimeline } from "../animation/timeline";

export function player(
  s: Scene,
  textures: Map<string, Texture>,
  rigs = new Map<string, Resource>(),
  debug?: string,
  autoCamera = true,
) {
  check(s);
  if (
    s.items.some(
      (i) =>
        i.tilemap?.parallaxX !== undefined ||
        i.tilemap?.parallaxY !== undefined,
    )
  ) {
    s = structuredClone(s);
    upgradeNative(s);
  }
  const ownedTiles: Texture[] = [];
  const regions = new Map<string, Map<string, Texture>>();
  for (const a of s.assets)
    if (a.frames) {
      const base = textures.get(a.id)!;
      validateRegions(a.frames, base.width, base.height);
      regions.set(a.id, new Map());
    }
  const container = new Container();
  const components = mountComponents(container);
  const sprites = new Map<string, Sprite>();
  const ropes = new Map<string, ReturnType<typeof createRope>>();
  const states = new Map<string, Item>();
  const nodes = new Map<string, Container>();
  const layers = new Map(s.layers?.map((l) => [l.id, new RenderLayer()]));
  const animations = new Map<string, (t: number) => void>();
  const overrides = new Map<
    string,
    (t: number, name: string, loop: boolean) => void
  >();
  const emitters = new Map<string, ReturnType<typeof createEmitter>>();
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
    if (
      !i.rope &&
      !i.group &&
      !i.shape &&
      i.text === undefined &&
      !texture &&
      !skeleton
    )
      throw Error("Missing texture: " + i.name);
    if (i.rope) ropes.set(i.id, createRope(i, texture));
    const mount = components.layerParent(i, parent);
    const settings = nativeProps(i, "orbit.particles");
    if (settings) {
      let tex = settings.texture
        ? textures.get(settings.texture)
        : Texture.WHITE;
      if (!tex) throw Error("Missing particle texture: " + i.name);
      if (settings.frame) {
        const source = s.assets.find((a) => a.id === settings.texture)!;
        const cache = regions.get(source.id)!;
        if (!cache.has(settings.frame))
          cache.set(
            settings.frame,
            regionTexture(
              tex,
              source.frames!.find((f) => f.name === settings.frame)!,
            ),
          );
        tex = cache.get(settings.frame)!;
      }
      const emitter = createEmitter(s, i, settings, tex);
      mount.addChild(emitter.layer);
      if (i.layer) layers.get(i.layer)!.attach(emitter.layer);
      emitters.set(i.id, emitter);
    }
    const p = mount.addChild(
      i.tilemap
        ? renderTiles(i, atlas!, texture!, ownedTiles)
        : i.rope
          ? ropes.get(i.id)!.mesh
          : i.group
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
    states.set(
      i.id,
      i.rope
        ? {
            ropeStart: 0,
            ropeEnd: 1,
            ropeProgress: 0,
            ...i,
            keyed: s.clips.some(
              (c) => c.target === i.id && c.field === "ropeProgress",
            )
              ? [...(i.keyed ?? []), "ropeProgress"]
              : i.keyed,
          }
        : { ...i },
    );
  }
  for (const layer of layers.values()) container.addChild(layer);
  const timeline = createTimeline(s, states);
  let current = activeCamera(s);
  const zooms = new Map<string, number>();
  function applyCamera(
    enabled = true,
    override?: {
      id?: string;
      zooms: Map<string, number>;
      parallax?: Map<string, Parallax>;
    },
  ) {
    components.reset();
    const item = override?.id ? activeCamera(s, override.id) : current;
    if (!item && !s.camera) return;
    const c = cameraOf(item);
    const target = nodes.get(c?.target ?? item?.id ?? s.camera?.target ?? "");
    const point = target ? container.toLocal(target.pivot, target) : undefined;
    const settings =
      item && c
        ? {
            ...c,
            x: item.x,
            y: item.y,
            zoom: override?.zooms.get(item.id) ?? zooms.get(item.id) ?? c.zoom,
          }
        : s.camera;
    const pose = enabled
      ? cameraPose(s, point, settings)
      : { x: 0, y: 0, zoom: 1 };
    container.position.set(pose.x, pose.y);
    container.scale.set(pose.zoom);
    if (enabled)
      components.update(
        (s.width / 2 - pose.x) / pose.zoom - s.width / 2,
        (s.height / 2 - pose.y) / pose.zoom - s.height / 2,
        override?.parallax,
      );
  }
  const hasPhysics = usesModule(s, "physics").length > 0;
  let physics: ReturnType<typeof createPhysics> | undefined;
  function simulate(t: number) {
    if (!hasPhysics) return;
    const tick = Math.max(0, Math.round(t * 60));
    if (!tick || tick < (physics?.tick ?? 0)) {
      physics?.dispose();
      physics = undefined;
    }
    if (!tick) return;
    if (!Number.isSafeInteger(tick) || tick - (physics?.tick ?? 0) > 36000)
      throw Error("Physics seek exceeds 10 minutes");
    physics ??= createPhysics(s, nodes);
    physics.advance(tick);
  }
  function sync(t = timeline.time()) {
    for (const show of animations.values()) show(t);
    states.forEach((v, id) => pose(nodes.get(id)!, motionPose(v, t)));
    for (const [id, rope] of ropes) {
      const item = states.get(id)!;
      const source = states.get(item.rope!.source ?? "");
      if (
        source?.motion &&
        source.parent === item.parent &&
        item.rope?.mode === "Trail"
      ) {
        rope.mesh.position.set(source.x, source.y);
      }
      rope.update(item, source?.motion ?? item.motion, t);
    }
    for (const [id, e] of emitters) {
      const node = nodes.get(id)!;
      e.layer.visible = node.visible;
      e.layer.alpha = node.alpha;
      e.sample(t);
    }
    if (autoCamera) {
      simulate(t);
      applyCamera();
    }
  }
  sync(0);
  timeline.eventCallback("onUpdate", sync);
  return {
    container,
    applyCamera,
    simulate,
    getBody: (id: string) => physics?.getBody(id),
    teleport: (id: string, x: number, y: number) =>
      physics?.teleport(id, x, y) ?? false,
    moveX: (id: string, speed: number) => physics?.moveX(id, speed) ?? false,
    jump: (id: string, speed: number) => physics?.jump(id, speed) ?? false,
    getContacts: () => physics?.contacts ?? [],
    getActiveCamera: () => current?.id,
    setActiveCamera(id: string) {
      const item = activeCamera(s, id);
      if (!id || !item) throw Error("Unknown camera");
      current = item;
      applyCamera();
    },
    setCameraZoom(zoom: number, id = current?.id) {
      if (
        !id ||
        !activeCamera(s, id) ||
        !Number.isFinite(zoom) ||
        zoom < 0.1 ||
        zoom > 10
      )
        throw Error("Invalid camera zoom");
      zooms.set(id, zoom);
      applyCamera();
    },
    sprites,
    nodes,
    overrides,
    layers,
    timeline,
    seek(t: number, solo?: string, soloTime = 0) {
      timeline.time(t, true);
      sync(t);
      if (solo) animations.get(solo)?.(soloTime);
    },
    destroy() {
      physics?.dispose();
      timeline.kill();
      for (const layer of layers.values()) layer.detachAll();
      for (const e of emitters.values()) e.destroy();
      components.dispose();
      container.destroy({ children: true });
      for (const texture of ownedTiles) texture.destroy(false);
      for (const frames of regions.values())
        for (const t of frames.values()) t.destroy(false);
    },
  };
}
