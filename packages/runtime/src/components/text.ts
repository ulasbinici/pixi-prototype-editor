import { type Item } from "@orbit/core";
import { BitmapText, Text } from "pixi.js";

export function makeText(i: Item) {
  if (i.bitmap)
    return new BitmapText({
      text: i.text,
      style: {
        fontFamily: i.font,
        fontSize: i.fontSize,
        letterSpacing: i.letterSpacing,
        align: i.align,
        lineHeight: i.lineHeight || 0,
        wordWrap: !!i.wrap,
        wordWrapWidth: i.wrap || 500,
      },
    });
  return new Text({
    text: i.text,
    style: {
      fontFamily: i.font ?? "Arial",
      fontSize: i.fontSize ?? 64,
      letterSpacing: i.letterSpacing ?? 0,
      fill: i.fill ?? "#ffffff",
      fontWeight: i.bold ? "bold" : "normal",
      fontStyle: i.italic ? "italic" : "normal",
      align: i.align,
      lineHeight: i.lineHeight || 0,
      wordWrap: !!i.wrap,
      wordWrapWidth: i.wrap || 500,
      breakWords: true,
      stroke: { color: i.stroke ?? "#151632", width: i.strokeWidth ?? 0 },
      dropShadow: i.shadow
        ? { color: "#000000", distance: 6, blur: 4, alpha: 0.65 }
        : false,
    },
  });
}
