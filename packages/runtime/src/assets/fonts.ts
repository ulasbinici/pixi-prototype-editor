import { type FontAsset } from "@orbit/core";
import { BitmapFont, bitmapFontTextParser, Cache, Texture } from "pixi.js";

export function readBitmap(bytes: Uint8Array) {
  const data = bitmapFontTextParser.parse(
    new TextDecoder().decode(bytes).trim(),
  );
  if (
    data.pages.length !== 1 ||
    !data.pages[0]?.file ||
    !Object.keys(data.chars).length
  )
    throw Error("Choose a single-page BMFont text file");
  return data;
}
export async function installFont(
  f: FontAsset,
  bytes: Uint8Array,
  page?: Uint8Array,
) {
  if (f.page) {
    if (!page) throw Error("Missing " + f.page);
    const data = readBitmap(bytes);
    data.fontFamily = f.id;
    const img = new Image();
    const url = URL.createObjectURL(new Blob([new Uint8Array(page)]));
    try {
      img.src = url;
      await img.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
    const font = new BitmapFont({ data, textures: [Texture.from(img)] });
    // Pixi’s bitmap cache parser adds the -bitmap lookup key.
    const key = f.id;
    if (Cache.has(key)) Cache.remove(key);
    Cache.set(key, font);
    return () => {
      if (Cache.has(key) && Cache.get(key) === font) Cache.remove(key);
      font.destroy();
    };
  }
  const face = new FontFace(f.id, new Uint8Array(bytes).buffer);
  await face.load();
  document.fonts.add(face);
  return () => document.fonts.delete(face);
}
