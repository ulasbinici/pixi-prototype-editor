import { cameraOf } from "@orbit/core";
import { remapReferences } from "@orbit/core";
import { tree, type Scene, type Item } from "@orbit/core";
import { sprite, uid } from "@orbit/core";
import { readTrack, writeTrack, sample } from "./keyframes";

import { Matrix } from "pixi.js";
export type Transform = Pick<
  Item,
  | "x"
  | "y"
  | "scale"
  | "rotation"
  | "stretchX"
  | "stretchY"
  | "pivotX"
  | "pivotY"
  | "skewX"
>;
const identity = { x: 0, y: 0, scale: 1, rotation: 0 };
export function matrix(t: Transform) {
  const r = (t.rotation * Math.PI) / 180,
    q = r - (t.skewX ?? 0);
  const sx = t.scale * (t.stretchX ?? 1),
    sy = t.scale * (t.stretchY ?? 1);
  const a = Math.cos(r) * sx,
    b = Math.sin(r) * sx,
    c = -Math.sin(q) * sy,
    d = Math.cos(q) * sy;
  const px = t.pivotX ?? 0,
    py = t.pivotY ?? 0;
  return new Matrix(a, b, c, d, t.x - a * px - c * py, t.y - b * px - d * py);
}
function decompose(
  m: Matrix,
  original: Transform,
  parent: Transform,
  scale: number,
  angle: number,
): Transform {
  const { a, b, c, d } = m;
  const pivotX = original.pivotX ?? 0,
    pivotY = original.pivotY ?? 0;
  const pt = m.apply({ x: pivotX, y: pivotY });
  // Preserve reflections across world/local conversions instead of adding 180° rotation or skew.
  const signX =
    Math.sign(scale * (original.stretchX ?? 1) * (parent.stretchX ?? 1)) || 1;
  const signY =
    Math.sign(scale * (original.stretchY ?? 1) * (parent.stretchY ?? 1)) || 1;
  const r = Math.atan2(b * signX, a * signX),
    q = Math.atan2(-c * signY, d * signY);
  const degrees = (r * 180) / Math.PI;
  return {
    x: pt.x,
    y: pt.y,
    pivotX,
    pivotY,
    scale,
    rotation: degrees + 360 * Math.round((angle - degrees) / 360),
    skewX: Math.atan2(Math.sin(r - q), Math.cos(r - q)),
    stretchX: scale ? (signX * Math.hypot(a, b)) / scale : 1,
    stretchY: scale ? (signY * Math.hypot(c, d)) / scale : 1,
  };
}
export function compose(parent: Transform, child: Transform) {
  return decompose(
    matrix(parent).append(matrix(child)),
    child,
    parent,
    parent.scale * child.scale,
    parent.rotation + child.rotation,
  );
}
export function local(parent: Transform, w: Transform) {
  if (!parent.scale) throw Error("Cannot edit inside a zero-scale container");
  return decompose(
    matrix(parent).invert().append(matrix(w)),
    w,
    parent,
    w.scale / parent.scale,
    w.rotation - parent.rotation,
  );
}
export function world(s: Scene, id?: string): Transform {
  const item = id && s.items.find((i) => i.id === id);
  return item ? compose(world(s, item.parent), item) : identity;
}
export function ancestors(s: Scene, i: Item) {
  const list: Item[] = [];
  while (i.parent) {
    i = s.items.find((n) => n.id === i.parent)!;
    list.push(i);
  }
  return list;
}
export function roots(s: Scene, ids: string[]) {
  return s.items.filter(
    (i) =>
      ids.includes(i.id) && !ancestors(s, i).some((a) => ids.includes(a.id)),
  );
}
export function subtree(s: Scene, ids: string[]) {
  return s.items.filter(
    (i) =>
      ids.includes(i.id) || ancestors(s, i).some((a) => ids.includes(a.id)),
  );
}
export function reparent(s: Scene, i: Item, parent?: string) {
  if (i.parent === parent) return;
  if (parent && subtree(s, [i.id]).some((n) => n.id === parent))
    throw Error("A container cannot be its own child");
  const old = world(s, i.parent),
    next = world(s, parent);
  const convert = (v: Transform) => local(next, compose(old, v));
  const pose = convert(i);
  // A change of axes mixes both position tracks. Project each keyed pose
  // using the other axis at that instant, including single-axis animation.
  const mixed =
    Math.abs(Math.sin(((old.rotation - next.rotation) * Math.PI) / 180)) > 1e-9;
  if (mixed) {
    const x = readTrack(s, i, "x"),
      y = readTrack(s, i, "y");
    const times = [...new Set([...x, ...y].map((k) => k.time))].sort(
      (a, b) => a - b,
    );
    if (times.length > 1) {
      const positions = times.map((time) =>
        convert({ ...i, x: sample(x, time, i.x), y: sample(y, time, i.y) }),
      );
      for (const axis of ["x", "y"] as const) {
        const own = axis === "x" ? x : y,
          other = axis === "x" ? y : x;
        writeTrack(
          s,
          i.id,
          axis,
          times.map((time, index) => {
            const key = own.find((k) => k.time === time);
            const source = key ?? other.find((k) => k.time === time)!;
            return {
              time,
              id: key?.id ?? uid(),
              value: positions[index][axis],
              ease: source.ease,
            };
          }),
        );
      }
    }
  }
  for (const c of s.clips) {
    if (c.target !== i.id || !["x", "y", "scale", "rotation"].includes(c.field))
      continue;
    if (mixed && (c.field === "x" || c.field === "y")) continue;
    c.to = convert({ ...i, [c.field]: c.to })[c.field as keyof Transform]!;
  }
  Object.assign(i, pose, { parent });
}
export function group(s: Scene, ids: string[], id: string) {
  const items = roots(s, ids);
  const parent = items[0]?.parent;
  if (items.some((i) => i.parent !== parent))
    throw Error("Select siblings to group");
  const average = (key: "x" | "y") =>
    items.reduce((sum, i) => sum + i[key], 0) / items.length;
  const g = {
    ...sprite(
      "",
      "Container",
      items.length ? average("x") : s.width / 2,
      items.length ? average("y") : s.height / 2,
    ),
    id,
    group: true,
    parent,
  };
  s.items.splice(
    items.length ? s.items.indexOf(items.at(-1)!) + 1 : s.items.length,
    0,
    g,
  );
  for (const i of items) reparent(s, i, id);
}
export function ungroup(s: Scene, g: Item) {
  s.clips = s.clips.filter((c) => c.target !== g.id);
  const children = s.items.filter((i) => i.parent === g.id);
  for (const i of children) reparent(s, i, g.parent);
  s.items = s.items.filter((i) => !children.includes(i));
  s.items.splice(
    s.items.findIndex((i) => i.id === g.id),
    1,
    ...children,
  );
}
export function paste(s: Scene, source: Scene, ids: string[]) {
  const items = subtree(source, ids);
  const mapping = new Map(items.map((i) => [i.id, uid()]));
  const instances = new Map<string, string>();
  const result: string[] = [];
  for (const i of items) {
    const copy = structuredClone(i);
    if (copy.prefab) {
      const p = copy.prefab;
      const root = source.prefabs
        ?.find((t) => t.id === p.id)
        ?.items.find((n) => !n.parent);
      if (
        !items.some(
          (n) => n.prefab?.instance === p.instance && n.prefab.key === root?.id,
        )
      )
        delete copy.prefab;
      else {
        if (!instances.has(p.instance)) instances.set(p.instance, uid());
        p.instance = instances.get(p.instance)!;
      }
    }
    const cam = cameraOf(copy, true);
    if (cam?.target) cam.target = mapping.get(cam.target) ?? cam.target;
    if (copy.rope?.source)
      copy.rope.source = mapping.get(copy.rope.source) ?? copy.rope.source;
    copy.id = mapping.get(i.id)!;
    for (const binding of copy.components ?? []) {
      if (binding.component) {
        remapReferences(binding.values, "SceneObject", mapping);
        remapReferences(binding.values, "Spine", mapping);
        continue;
      }
      for (const [key, value] of Object.entries(binding.values))
        if (typeof value === "string" && mapping.has(value))
          binding.values[key] = mapping.get(value)!;
    }
    if (i.parent && mapping.has(i.parent)) copy.parent = mapping.get(i.parent);
    else {
      result.push(copy.id);
      copy.name += " copy";
      copy.x += 24;
      copy.y += 24;
      if (!s.items.some((n) => n.id === i.parent)) delete copy.parent;
    }
    if (!s.layers?.some((l) => l.id === copy.layer)) delete copy.layer;
    s.items.push(copy);
  }
  for (const c of source.clips) {
    const target = mapping.get(c.target);
    if (target)
      s.clips.push({
        ...c,
        id: uid(),
        target,
        to:
          c.to +
          (result.includes(target) && ["x", "y"].includes(c.field) ? 24 : 0),
      });
  }
  return result;
}
export function drawOrder(s: Scene) {
  const rows = tree(s).map((r) => r.item);
  const order: Item[] = [];
  function visit(item: Item) {
    if (!item.group) order.push(item);
    else
      for (const child of rows)
        if (child.parent === item.id && !child.layer) visit(child);
  }
  for (const i of rows) if (!i.parent && !i.layer) visit(i);
  for (const layer of s.layers ?? [])
    for (const i of rows) if (i.layer === layer.id) visit(i);
  return order;
}
