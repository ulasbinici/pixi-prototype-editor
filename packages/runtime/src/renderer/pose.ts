import { geometry, type Item } from "@orbit/core";
import {
  BitmapText,
  Text,
  Graphics,
  Rectangle,
  Container,
  Sprite,
} from "pixi.js";

function drawShape(g: Graphics, i: Item) {
  const [w, h] = geometry(i),
    x = -i.anchorX * w,
    y = -i.anchorY * h;
  const cx = x + w / 2,
    cy = y + h / 2;
  g.clear();
  switch (i.shape) {
    case "Line":
      g.moveTo(x, cy).lineTo(x + w, cy);
      break;
    case "Rectangle":
      g.rect(x, y, w, h);
      break;
    case "Rounded rectangle":
      g.roundRect(
        x,
        y,
        w,
        h,
        Math.max(0, Math.min(i.radius ?? 0, w / 2, h / 2)),
      );
      break;
    case "Circle":
    case "Ellipse":
      g.ellipse(cx, cy, w / 2, h / 2);
      break;
    default: {
      const star = i.shape === "Star",
        count =
          Math.max(3, Math.min(32, Math.round(i.sides ?? 5))) * (star ? 2 : 1);
      const points = [];
      for (let j = 0; j < count; j++) {
        const angle = (2 * Math.PI * j) / count - Math.PI / 2,
          ratio = star && j % 2 ? 0.46 : 1;
        points.push(
          cx + ((Math.cos(angle) * w) / 2) * ratio,
          cy + ((Math.sin(angle) * h) / 2) * ratio,
        );
      }
      g.poly(points, true);
    }
  }
  if (i.filled && i.shape !== "Line")
    g.fill({
      color: i.fill,
      alpha: Math.min(1, Math.max(0, i.fillAlpha ?? 1)),
    });
  if (i.strokeWidth && i.strokeWidth > 0)
    g.stroke({
      width: i.strokeWidth,
      color: i.stroke,
      alignment: i.strokeAlign,
    });
}
export function pose(p: Container, i: Item) {
  if (p instanceof Graphics) drawShape(p, i);
  p.position.set(i.x, i.y);
  p.scale.set(i.scale * (i.stretchX ?? 1), i.scale * (i.stretchY ?? 1));
  p.skew.set(i.skewX ?? 0, 0);
  p.pivot.set(i.pivotX ?? 0, i.pivotY ?? 0);
  p.angle = i.rotation;
  p.alpha = i.alpha;
  if (p instanceof Text) {
    p.style.fontSize = Math.max(1, i.fontSize ?? 64);
    p.style.letterSpacing = i.letterSpacing ?? 0;
    p.style.stroke = {
      color: i.stroke ?? "#191438",
      width: Math.max(0, i.strokeWidth ?? 0),
    };
  }
  if (p instanceof BitmapText) {
    p.style.fontSize = Math.max(1, i.fontSize ?? 64);
    p.style.letterSpacing = i.letterSpacing ?? 0;
  }
  if (p instanceof Sprite || p instanceof Text || p instanceof BitmapText)
    p.anchor.set(i.anchorX, i.anchorY);
  p.tint = i.tint;
  p.blendMode = i.blend;
  p.visible = i.visible;
}
