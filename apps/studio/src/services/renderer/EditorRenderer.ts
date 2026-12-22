import { world, drawOrder, ancestors, subtree, matrix } from "$editor/scene";
import type { Item } from "@orbit/core";
import { Application, BitmapText, MeshRope, Point, Text } from "pixi.js";
import { makeText, player } from "@orbit/runtime";
import { geometry, sequenceAt, type Scene } from "@orbit/core";
import { playback } from "@orbit/core";
import type { AssetStore } from "../assets/AssetStore";
export type ScriptPose = {
  flip?: boolean;
  x: number;
  y: number;
  rotation: number;
  alpha: number;
};
export type ScriptAnimation = {
  name: string;
  speed: number;
  start: number;
  duration: number;
  loop: boolean;
};

export function applyScriptFrame(
  view: ReturnType<typeof player>,
  time: number,
  offsets?: Map<string, ScriptPose>,
  actions?: Map<string, ScriptAnimation>,
  texts?: Map<string, string>,
) {
  texts?.forEach((value, id) => {
    const node = view.nodes.get(id);
    if (
      (node instanceof Text || node instanceof BitmapText) &&
      node.text !== value
    )
      node.text = value;
  });
  offsets?.forEach((offset, id) => {
    const node = view?.nodes.get(id);
    if (!node) return;
    node.x += offset.x;
    node.y += offset.y;
    node.angle += offset.rotation;
    node.alpha *= offset.alpha;
    if (offset.flip) node.scale.x *= -1;
  });
  actions?.forEach((a, id) => {
    const t = (time - a.start) * a.speed;
    if (a.loop || t < a.duration) view?.overrides.get(id)?.(t, a.name, a.loop);
  });
}
export function createRenderer(
  app: Application,
  { textures, rigs }: AssetStore,
) {
  let view: ReturnType<typeof player> | undefined;
  const authoredTexts = new Map<string, string>();
  let restoreText = false;
  function refresh(s: Scene, debug?: string) {
    view?.destroy();
    authoredTexts.clear();
    for (const item of s.items) {
      if (item.text !== undefined) authoredTexts.set(item.id, item.text);
    }

    // The DOM frame paints the game background. Off-frame pixels stay transparent.
    app.renderer.background.alpha = 0;
    view = player(s, textures, rigs, debug, false);
    app.stage.addChild(view.container);
  }
  function render(
    frame: {
      width: number;
      height: number;
      x: number;
      y: number;
      scale: number;
    },
    time: number,
    solo?: string,
    soloTime = 0,
    offsets?: Map<string, ScriptPose>,
    actions?: Map<string, ScriptAnimation>,
    camera = false,
    override?: { id?: string; zooms: Map<string, number> },
    physics = false,
    syncPhysics?: (view: ReturnType<typeof player>) => void,
    texts?: Map<string, string>,
  ) {
    if (!view) return;
    if (app.screen.width !== frame.width || app.screen.height !== frame.height)
      app.renderer.resize(frame.width, frame.height);
    app.stage.position.set(frame.x, frame.y);
    app.stage.scale.set(frame.scale);
    view.seek(time, solo, soloTime);
    const labels = texts ?? (restoreText ? authoredTexts : undefined);
    applyScriptFrame(view, time, offsets, actions, labels);
    restoreText = !!texts?.size;
    view.simulate(camera && physics ? time : 0);
    if (camera && physics) syncPhysics?.(view);
    view.applyCamera(camera, override);
    app.render();
  }
  function hit(s: Scene, x: number, y: number, skipTiles = false) {
    if (view) {
      x = (x - view.container.x) / view.container.scale.x;
      y = (y - view.container.y) / view.container.scale.y;
    }
    return drawOrder(s)
      .reverse()
      .find((node) => {
        if (skipTiles && node.tilemap) return false;
        if ([node, ...ancestors(s, node)].some((n) => !n.visible || n.locked))
          return false;
        const p = matrix(world(s, node.id)).applyInverse({ x, y });
        if (node.rope) {
          const mesh = view?.nodes.get(node.id);
          return (
            mesh instanceof MeshRope && mesh.visible && mesh.containsPoint(p)
          );
        }
        const [w, h] = dimensions(s, node);
        const u = p.x / w + node.anchorX,
          v = p.y / h + node.anchorY;
        if (u < 0 || u > 1 || v < 0 || v > 1) return false;
        if (node.tilemap) {
          const { columns, rows, cells } = node.tilemap;
          return (
            u < 1 &&
            v < 1 &&
            cells[Math.floor(v * rows) * columns + Math.floor(u * columns)] !=
              null
          );
        }
        return true;
      });
  }
  function bounds(s: Scene, item: Item, relative = false) {
    const inverse = relative ? matrix(world(s, item.id)).invert() : null;
    const points = subtree(s, [item.id])
      .filter((i) => !i.group)
      .flatMap((i) => {
        const w = world(s, i.id),
          [width, height] = dimensions(s, i);
        const rect = i.rope
          ? view?.nodes.get(i.id)?.getLocalBounds()
          : undefined;
        return [0, 1].flatMap((x) =>
          [0, 1].map((y) =>
            (inverse ? inverse.clone().append(matrix(w)) : matrix(w)).apply({
              x: rect ? rect.x + x * rect.width : (x - i.anchorX) * width,
              y: rect ? rect.y + y * rect.height : (y - i.anchorY) * height,
            }),
          ),
        );
      });
    if (!points.length)
      points.push(
        relative
          ? new Point()
          : matrix(world(s, item.id)).apply({ x: 0, y: 0 }),
      );
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    return {
      left,
      right,
      top,
      bottom,
      width: right - left,
      height: bottom - top,
      x: (left + right) / 2,
      y: (top + bottom) / 2,
    };
  }
  function dimensions(s: Scene, i: Item) {
    if (i.tilemap)
      return [
        i.tilemap.columns * i.tilemap.size,
        i.tilemap.rows * (i.tilemap.height ?? i.tilemap.size),
      ];
    if (i.text !== undefined) {
      const text = makeText(i);
      const size = [Math.max(1, text.width), Math.max(1, text.height)];
      text.destroy();
      return size;
    }
    if (i.rope) {
      const b = view?.nodes.get(i.id)?.getLocalBounds();
      return [b?.width || 1, b?.height || 1];
    }
    if (i.shape) return geometry(i);
    const rig = s.assets.find((a) => a.id === i.asset)?.spine;
    if (rig) return [rig.width, rig.height];
    if (i.frame) {
      const key = i.playback
        ? sequenceAt(
            s.assets.find((a) => a.id === i.asset)!,
            i.playback,
            0,
          ).key
        : i.frame;
      const frame = s.assets
        .find((a) => a.id === i.asset)!
        .frames!.find((f) => f.name === key)!;
      return [frame.width, frame.height];
    }
    const t = textures.get(i.asset)!;
    return [t.width, t.height];
  }

  return {
    refresh,
    render,
    hit,
    bounds,
    dispose() {
      view?.destroy();
      view = undefined;
    },
  };
}
