import type { Scene, Item } from "@orbit/core";
import { ancestors } from "./scene";
export function selectable(scene: Scene) {
  return scene.items.filter(
    (i) =>
      !i.group &&
      [i, ...ancestors(scene, i)].every((n) => n.visible && !n.locked),
  );
}
export function pickTarget(scene: Scene, item: Item, groups: boolean) {
  return groups ? (ancestors(scene, item).at(-1) ?? item) : item;
}
export function createMarquee() {
  let box = $state<{
    left: number;
    top: number;
    width: number;
    height: number;
  }>();
  return {
    get box() {
      return box;
    },
    clear() {
      box = undefined;
    },
    start(
      e: PointerEvent,
      stage: HTMLElement,
      scale: number,
      scene: Scene,
      ids: string[],
      bounds: (
        s: Scene,
        i: Item,
      ) => { left: number; right: number; top: number; bottom: number },
      choose: (ids: string[]) => void,
      options: {
        selectGroups: boolean;
        skipTiles: boolean;
        contained: boolean;
      },
    ) {
      const { left, top } = stage.getBoundingClientRect();
      const add = e.shiftKey || e.ctrlKey || e.metaKey;
      const initial = add ? ids : [];
      const candidates = selectable(scene).filter(
        (i) => !options.skipTiles || !i.tilemap,
      );
      const items = [
        ...new Set(
          candidates.map((i) =>
            pickTarget(scene, i, options.selectGroups && !e.altKey),
          ),
        ),
      ].map((i) => ({
        id: i.id,
        b: bounds(scene, i),
      }));
      if (!add) choose([]);
      return (m: PointerEvent) => {
        const width = Math.abs(m.clientX - e.clientX),
          height = Math.abs(m.clientY - e.clientY);
        if (!box && width + height < 4) return;
        const x = Math.min(m.clientX, e.clientX) - left,
          y = Math.min(m.clientY, e.clientY) - top;
        box = { left: x, top: y, width, height };
        const hits = items
          .filter(({ b }) =>
            options.contained
              ? b.left * scale >= x &&
                b.right * scale <= x + width &&
                b.top * scale >= y &&
                b.bottom * scale <= y + height
              : b.right * scale >= x &&
                b.left * scale <= x + width &&
                b.bottom * scale >= y &&
                b.top * scale <= y + height,
          )
          .map((i) => i.id);
        choose([...new Set([...initial, ...hits])]);
      };
    },
  };
}
