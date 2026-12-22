import { cameraOf } from "../components/native";
import type { Scene, Item, ConfigValue } from "./model";
import { uid } from "../utils";
import { tree } from "./graph";

function refs(value: ConfigValue, ids: Map<string, string>) {
  if (!value || typeof value !== "object") return;
  if (
    !Array.isArray(value) &&
    (value.$ref === "SceneObject" || value.$ref === "Spine") &&
    typeof value.id === "string"
  ) {
    value.id = ids.get(value.id) ?? "";
    return;
  }
  for (const child of Object.values(value)) refs(child, ids);
}
function mapped(
  node: Item,
  ids: Map<string, string>,
  external: Set<string> = new Set(),
) {
  const copy = structuredClone(node);
  delete copy.prefab;
  const cam = cameraOf(copy, true);
  if (cam?.target) cam.target = ids.get(cam.target);
  if (copy.rope?.source) copy.rope.source = ids.get(copy.rope.source);
  copy.id = ids.get(node.id)!;
  copy.parent = node.parent ? ids.get(node.parent) : undefined;
  for (const b of copy.components ?? []) {
    if (b.component) refs(b.values, ids);
    else
      for (const [key, v] of Object.entries(b.values))
        if (typeof v === "string" && (ids.has(v) || external.has(v)))
          b.values[key] = ids.get(v) ?? "";
  }
  return copy;
}

export function createPrefab(s: Scene, id: string) {
  const ids = new Map<string, string>();
  for (const { item } of tree(s))
    if (item.id === id || (item.parent && ids.has(item.parent)))
      ids.set(item.id, uid());
  const nodes = s.items.filter((n) => ids.has(n.id));
  if (!nodes.length || nodes.some((n) => n.prefab))
    throw Error("Unpack linked objects before creating a prefab");
  const external = new Set(s.items.map((n) => n.id));
  const items = nodes.map((n) => mapped(n, ids, external));
  const clips = s.clips
    .filter((c) => ids.has(c.target))
    .map((c) => ({ ...c, id: uid(), target: ids.get(c.target)! }));
  const prefab = { id: uid(), items, clips };
  (s.prefabs ??= []).push(prefab);
  const instance = uid();
  for (const n of nodes)
    n.prefab = { id: prefab.id, key: ids.get(n.id)!, instance };
  return prefab;
}

export function placePrefab(s: Scene, id: string, x: number, y: number) {
  const p = s.prefabs?.find((t) => t.id === id);
  if (!p) throw Error("Missing prefab");
  const root = p.items.find((n) => !n.parent)!;
  const ids = new Map(p.items.map((n) => [n.id, uid()]));
  const instance = uid();
  for (const n of p.items) {
    const copy = mapped(n, ids);
    copy.prefab = { id, key: n.id, instance };
    if (n === root) Object.assign(copy, { x, y });
    s.items.push(copy);
  }
  for (const c of p.clips) {
    const delta =
      c.target !== root.id
        ? 0
        : c.field === "x"
          ? x - root.x
          : c.field === "y"
            ? y - root.y
            : 0;
    s.clips.push({
      ...c,
      id: uid(),
      target: ids.get(c.target)!,
      to: c.to + delta,
    });
  }
  return ids.get(root.id)!;
}

// Compare against the previous template in each instance's own ID space.
function merge(base: unknown, current: unknown, next: unknown): unknown {
  if (JSON.stringify(base) === JSON.stringify(current))
    return structuredClone(next);
  if (Array.isArray(base) && Array.isArray(current) && Array.isArray(next)) {
    if (base.length !== current.length || base.length !== next.length)
      return current;
    return current.map((v, i) => merge(base[i], v, next[i]));
  }
  const record = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === "object" && !Array.isArray(v);
  if (
    !record(base) ||
    !record(current) ||
    !record(next) ||
    base.$ref ||
    base.script !== current.script ||
    base.component !== current.component ||
    base.script !== next.script ||
    base.component !== next.component
  )
    return current;
  return Object.fromEntries(
    [
      ...new Set([
        ...Object.keys(base),
        ...Object.keys(current),
        ...Object.keys(next),
      ]),
    ]
      .map((k) => [k, merge(base[k], current[k], next[k])])
      .filter(([, v]) => v !== undefined),
  );
}

export function editPrefab(
  s: Scene,
  id: string,
  action: "apply" | "revert" | "unpack",
) {
  const source = s.items.find((n) => n.id === id)!;
  const link = source.prefab!;
  const p = s.prefabs!.find((t) => t.id === link.id)!;
  const base = p.items.find((n) => n.id === link.key)!;
  const members = (instance: string) =>
    s.items.filter(
      (n) => n.prefab?.id === link.id && n.prefab.instance === instance,
    );
  const group = members(link.instance);
  if (action === "unpack") {
    for (const n of group) delete n.prefab;
    return;
  }
  const next = mapped(
    source,
    new Map(group.map((n) => [n.id, n.prefab!.key])),
    new Set(s.items.map((n) => n.id)),
  );
  next.parent = base.parent;
  if (!base.parent) Object.assign(next, { x: base.x, y: base.y });
  for (const [index, n] of s.items.entries()) {
    if (n.prefab?.id !== link.id || n.prefab.key !== link.key) continue;
    const ids = new Map(
      members(n.prefab.instance).map((m) => [m.prefab!.key, m.id]),
    );
    const original = mapped(base, ids);
    const result =
      action === "revert"
        ? original
        : (merge(original, n, mapped(next, ids)) as Item);
    if (action === "revert" && n !== source) continue;
    s.items[index] = {
      ...result,
      id: n.id,
      parent: n.parent,
      prefab: n.prefab,
      ...(!base.parent ? { x: n.x, y: n.y } : {}),
    };
  }
  if (action === "apply") p.items[p.items.indexOf(base)] = next;
}
