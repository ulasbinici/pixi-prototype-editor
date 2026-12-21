import type { Item, Scene } from "./model";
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
