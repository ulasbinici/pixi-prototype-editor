import type { Scene, Item } from "@orbit/core";
import { round } from "@orbit/core/utils";
import { matrix, world } from "$editor/scene";
import type { createRenderer } from "../services/renderer/EditorRenderer";

export function signedScale(n: number, min = 0.001) {
  return n < 0 ? Math.min(-min, n) : Math.max(min, n);
}

type TransformContext = {
  readonly s: Scene;
  readonly posed: Scene;
  readonly z: number;
  drag: ((event: PointerEvent) => void) | undefined;
  bounds: ReturnType<typeof createRenderer>["bounds"];
  update: (mutate: (draft: Scene) => void, record: boolean) => void;
  edit: (values: Partial<Item>, id: string, record: boolean) => void;
};

export function createTransformTools(ctx: TransformContext) {
  const { bounds, update, edit } = ctx;
  const handles = [
    { x: -1, y: -1, dir: "nw" },
    { x: 0, y: -1, dir: "n" },
    { x: 1, y: -1, dir: "ne" },
    { x: 1, y: 0, dir: "e" },
    { x: 1, y: 1, dir: "se" },
    { x: 0, y: 1, dir: "s" },
    { x: -1, y: 1, dir: "sw" },
    { x: -1, y: 0, dir: "w" },
  ];
  function outline(i: Item) {
    const w = world(ctx.posed, i.id),
      m = matrix(w),
      box = bounds(ctx.posed, i, true);
    const start = m.apply({ x: box.left, y: box.top });
    const sx = Math.hypot(m.a, m.b) || 1,
      sy = Math.hypot(m.c, m.d) || 1;
    return {
      i,
      w,
      box,
      left: start.x,
      anchor: m.apply({ x: 0, y: 0 }),
      top: start.y,
      width: box.width * sx,
      height: box.height * sy,
      css:
        "matrix(" +
        [m.a / sx, m.b / sx, m.c / sy, m.d / sy, 0, 0].join(",") +
        ")",
    };
  }
  function setPivot(i: Item, x: number, y: number, origin = ctx.s) {
    const fixed = matrix(i).apply({ x, y });
    update((d) => {
      const n = d.items.find((a) => a.id === i.id)!;
      Object.assign(n, {
        pivotX: round(x),
        pivotY: round(y),
        x: round(fixed.x),
        y: round(fixed.y),
      });
      for (const c of d.clips)
        if (c.target === i.id && (c.field === "x" || c.field === "y")) {
          const original = origin.clips.find((k) => k.id === c.id)!;
          c.to = round(original.to + n[c.field] - i[c.field]);
        }
    }, origin === ctx.s);
  }
  function pivotDrag(e: PointerEvent, i: Item) {
    e.stopPropagation();
    const origin = ctx.s,
      inv = matrix(world(ctx.s, i.id)).invert();
    ctx.drag = (m) => {
      const dx = (m.clientX - e.clientX) / ctx.z,
        dy = (m.clientY - e.clientY) / ctx.z;
      setPivot(
        i,
        (i.pivotX ?? 0) + inv.a * dx + inv.c * dy,
        (i.pivotY ?? 0) + inv.b * dx + inv.d * dy,
        origin,
      );
    };
  }
  function resize(e: PointerEvent, i: Item, h: (typeof handles)[number]) {
    e.stopPropagation();
    if (e.button !== 0) return;
    const origin = ctx.s,
      inv = matrix(world(ctx.s, i.id)).invert(),
      box = bounds(ctx.s, i, true);
    const fixed = {
      x: h.x > 0 ? box.left : h.x < 0 ? box.right : box.x,
      y: h.y > 0 ? box.top : h.y < 0 ? box.bottom : box.y,
    };
    const point = matrix(i).apply(fixed);
    ctx.drag = (m) => {
      const dx = (m.clientX - e.clientX) / ctx.z,
        dy = (m.clientY - e.clientY) / ctx.z;
      let fx = 1 + (h.x * (inv.a * dx + inv.c * dy)) / box.width;
      let fy = 1 + (h.y * (inv.b * dx + inv.d * dy)) / box.height;
      if (m.shiftKey && h.x && h.y)
        fx = fy = Math.abs(fx - 1) > Math.abs(fy - 1) ? fx : fy;
      const stretchX =
          fx === 1
            ? (i.stretchX ?? 1)
            : signedScale(round((i.stretchX ?? 1) * fx)),
        stretchY =
          fy === 1
            ? (i.stretchY ?? 1)
            : signedScale(round((i.stretchY ?? 1) * fy));
      const moved = matrix({ ...i, stretchX, stretchY }).apply(fixed);
      edit(
        {
          stretchX,
          stretchY,
          x: round(i.x + point.x - moved.x),
          y: round(i.y + point.y - moved.y),
        },
        i.id,
        origin === ctx.s,
      );
    };
  }
  return { handles, outline, setPivot, pivotDrag, resize };
}
