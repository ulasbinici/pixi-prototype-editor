import {
  atlasJSON,
  parseFrames,
  type Asset,
  type Region,
  validateRegions,
  validateAnimations,
} from "@orbit/core";
import { readFile, saveBlob } from "../project/files";
import type { AssetStore } from "./AssetStore";
import { strToU8, zipSync } from "fflate";

export function createAtlas({ images, register, sources }: AssetStore) {
  async function image(src: string) {
    const img = new Image();
    img.src = src;
    await img.decode();
    return img;
  }
  async function importSheet(file: File, files: File[]) {
    const data = JSON.parse(await file.text());
    if (!data?.frames || !data.meta?.image)
      throw Error("Choose a TexturePacker atlas JSON with meta.image");
    const filename = String(data.meta.image).split(/[\\/]/).pop()!;
    const input = files.find((f) => f.name === filename);
    if (!input)
      throw Error("Select " + filename + " and " + file.name + " together");
    if (!/\.(png|webp)$/i.test(filename))
      throw Error("Atlas image must be PNG or WebP");
    const frames = parseFrames(data);
    validateAnimations({
      id: "",
      name: "",
      path: "",
      frames,
      animations: data.animations,
    });
    const src = await readFile(input);
    const img = await image(src);
    validateRegions(frames, img.width, img.height);
    const id = crypto.randomUUID();
    await register(id, src);
    return {
      input,
      asset: {
        id,
        name: file.name.replace(/\.json$/i, ""),
        frames,
        animations: data.animations as Asset["animations"],
        path: "assets/" + id + (/\.png$/i.test(filename) ? ".png" : ".webp"),
      },
    };
  }

  // Shelf packing with a transparent gutter. Keep untrimmed pixels so anchors never shift.
  async function pack(name: string, assets: Asset[]): Promise<Asset> {
    if (!assets.length) throw Error("Select images to pack");
    const entries = await Promise.all(
      assets.map(async (a) => ({
        name: a.name,
        img: await image(sources.get(a.id)!),
      })),
    );
    const frames: Region[] = [];
    const used = new Set<string>();
    let x = 1,
      y = 1,
      row = 0,
      width = 0;
    const sorted = entries.sort((a, b) => b.img.height - a.img.height);
    const limit = Math.min(
      4096,
      Math.max(
        ...entries.map((e) => e.img.width + 2),
        Math.ceil(
          Math.sqrt(
            entries.reduce(
              (sum, e) => sum + (e.img.width + 2) * (e.img.height + 2),
              0,
            ),
          ),
        ),
      ),
    );
    for (const e of sorted) {
      const w = e.img.width,
        h = e.img.height;
      if (x + w + 1 > limit) {
        x = 1;
        y += row + 2;
        row = 0;
      }
      if (x + w + 1 > 4096 || y + h + 1 > 4096)
        throw Error(
          "Sheet exceeds 4096 pixels. Select fewer or smaller images.",
        );
      let key = e.name,
        index = 2;
      while (used.has(key))
        key = e.name.replace(/(\.[^.]+)?$/, (m) => "_" + index++ + m);
      used.add(key);
      frames.push({
        name: key,
        x,
        y,
        w,
        h,
        width: w,
        height: h,
        ox: 0,
        oy: 0,
        rotated: false,
      });
      x += w + 2;
      row = Math.max(row, h);
      width = Math.max(width, x - 1);
    }
    const el = document.createElement("canvas");
    el.width = width;
    el.height = y + row + 1;
    const ctx = el.getContext("2d")!;
    frames.forEach((f, j) => ctx.drawImage(sorted[j].img, f.x, f.y));
    const id = crypto.randomUUID();
    await register(id, el.toDataURL());
    return { id, name, frames, path: "assets/" + id + ".png" };
  }

  function exportSheet(a: Asset) {
    const stem = a.name.replace(/[^a-zA-Z0-9_-]/g, "_") || "Atlas";
    const file = stem + (a.path.endsWith(".png") ? ".png" : ".webp");
    const bytes = Uint8Array.from(
      atob(sources.get(a.id)!.split(",")[1]),
      (ch) => ch.charCodeAt(0),
    );
    const archive = zipSync(
      {
        [file]: bytes,
        [stem + ".json"]: strToU8(atlasJSON(a, file)),
      },
      { level: 0 },
    );
    saveBlob(stem + ".zip", new Blob([new Uint8Array(archive)]));
  }

  function thumbnail(id: string, f: Region) {
    return (canvas: HTMLCanvasElement) => {
      const img = images.get(id)!;
      const ratio = Math.min(150 / f.width, 120 / f.height);
      canvas.width = Math.max(1, Math.round(f.width * ratio));
      canvas.height = Math.max(1, Math.round(f.height * ratio));
      const ctx = canvas.getContext("2d")!;
      ctx.scale(ratio, ratio);
      ctx.translate(f.ox, f.oy);
      if (f.rotated) {
        ctx.translate(0, f.h);
        ctx.rotate(-Math.PI / 2);
      }
      const w = f.rotated ? f.h : f.w,
        h = f.rotated ? f.w : f.h;
      ctx.drawImage(img, f.x, f.y, w, h, 0, 0, w, h);
    };
  }

  return { pack, importSheet, exportSheet, thumbnail };
}
