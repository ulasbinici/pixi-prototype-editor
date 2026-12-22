import { cameraOf } from "@orbit/core";
import { renderTiles } from "../components/tilemap";
import {
  activeCamera,
  cameraPose,
  nativeProps,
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
  const scrolling: Array<(dx: number, dy: number) => void> = [];
  function layerParent(item: Item, parent: Container) {
    const props = nativeProps(item, "orbit.parallax");
    if (!props) return parent;
    const layer = parent.addChild(new Container());
    scrolling.push((dx, dy) => {
      const origin = parent.toLocal({ x: 0, y: 0 }, container);
      const point = parent.toLocal(
        {
          x: dx * (1 - props.factorX) + props.offsetX,
          y: dy * (1 - props.factorY) + props.offsetY,
        },
        container,
      );
      layer.position.set(point.x - origin.x, point.y - origin.y);
    });
    return layer;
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
    const p = layerParent(i, parent).addChild(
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
    override?: { id?: string; zooms: Map<string, number> },
  ) {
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
    for (const scroll of scrolling)
      scroll(
        (s.width / 2 - pose.x) / pose.zoom - s.width / 2,
        (s.height / 2 - pose.y) / pose.zoom - s.height / 2,
      );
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
    if (autoCamera) applyCamera();
  }
  sync(0);
  timeline.eventCallback("onUpdate", sync);
  return {
    container,
    applyCamera,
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
      timeline.time(t);
      sync(t);
      if (solo) animations.get(solo)?.(soloTime);
    },
    destroy() {
      timeline.kill();
      for (const layer of layers.values()) layer.detachAll();
      container.destroy({ children: true });
      for (const texture of ownedTiles) texture.destroy(false);
      for (const frames of regions.values())
        for (const t of frames.values()) t.destroy(false);
    },
  };
}
