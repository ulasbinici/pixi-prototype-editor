import { Container } from "pixi.js";
import { nativeProps, type Item, type Parallax } from "@orbit/core";
export function mountComponents(container: Container) {
  const wrappers: Container[] = [];
  const scrolling: Array<
    (dx: number, dy: number, overrides?: Map<string, Parallax>) => void
  > = [];
  function layerParent(item: Item, parent: Container) {
    const base = nativeProps(item, "orbit.parallax");
    if (!base) return parent;
    const layer = parent.addChild(new Container());
    wrappers.push(layer);
    scrolling.push((dx, dy, overrides) => {
      const props = overrides?.get(item.id) ?? base;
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

  return {
    layerParent,
    reset() {
      for (const w of wrappers) w.position.set(0);
    },
    update(dx: number, dy: number, overrides?: Map<string, Parallax>) {
      for (const scroll of scrolling) scroll(dx, dy, overrides);
    },
    dispose() {
      wrappers.length = scrolling.length = 0;
    },
  };
}
