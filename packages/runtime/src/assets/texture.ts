import { type Region } from "@orbit/core";
import { Rectangle, Texture } from "pixi.js";

export function regionTexture(sheet: Texture, f: Region) {
  return new Texture({
    source: sheet.source,
    label: f.name,
    frame: new Rectangle(
      f.x,
      f.y,
      f.rotated ? f.h : f.w,
      f.rotated ? f.w : f.h,
    ),
    orig: new Rectangle(0, 0, f.width, f.height),
    trim: new Rectangle(f.ox, f.oy, f.w, f.h),
    rotate: f.rotated ? 2 : 0,
  });
}
