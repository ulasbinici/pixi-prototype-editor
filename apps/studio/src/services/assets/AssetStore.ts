import { decodeAudio, type AudioData } from "@orbit/runtime";
import { parseRegions, audioFormat, type SoundAsset } from "@orbit/core";
import { Application, Texture, Cache, type BitmapFont } from "pixi.js";
import { installFont } from "@orbit/runtime";
import { type FontAsset } from "@orbit/core";
import { zipSync } from "fflate";
import { readRig, rigNode, type Resource } from "@orbit/runtime";
import { playback, type Asset } from "@orbit/core";
import { sprite } from "@orbit/core";
import { saveBlob, readFile } from "../project/files";

export function createAssets(app: Application) {
  const audioBank = new Map<string, AudioData>();
  async function importAudio(files: File[]) {
    const audio = files.filter((f) => audioFormat.test(f.name)),
      maps = files.filter((f) => /\.json$/i.test(f.name));
    const result: SoundAsset[] = [];
    const loaded = new Map<string, AudioData>();
    const used = new Set<File>();
    for (const file of audio) {
      const base = file.name.replace(audioFormat, "");
      const map =
        maps.find((m) => m.name === base + ".json") ??
        (maps.length === 1 && audio.length === 1 ? maps[0] : undefined);
      if (map) used.add(map);
      const json = map ? new Uint8Array(await map.arrayBuffer()) : undefined;
      const data = await decodeAudio(
        new Uint8Array(await file.arrayBuffer()),
        json,
      );
      const id = crypto.randomUUID(),
        duration = data.buffer.duration;
      const regions = parseRegions(json, duration);
      result.push({
        id,
        name: file.name,
        path: "audio/" + id + file.name.slice(base.length),
        map: map ? "audio/" + id + ".json" : undefined,
        duration,
        regions,
      });
      loaded.set(id, data);
    }
    if (used.size !== maps.length)
      throw Error("Select matching sound and JSON filenames");
    loaded.forEach((v, k) => audioBank.set(k, v));
    return result;
  }
  const rigs = new Map<string, Resource>();
  const rigFiles = new Map<string, Record<string, Uint8Array>>();
  function rigItem(a: Asset, x: number, y: number) {
    const r = a.spine!,
      name = Object.hasOwn(r.clips, "idle") ? "idle" : Object.keys(r.clips)[0];
    return {
      ...sprite(a.id, a.name, x, y),
      playback: { ...playback(name), skin: r.skins[0], mix: 0.15, track: 0 },
    };
  }
  async function registerRig(
    id: string,
    name: string,
    path: string,
    atlas: string,
    read: (path: string) => Promise<Uint8Array>,
  ) {
    const raw: Record<string, Uint8Array> = {};
    const res = await readRig(
      path,
      atlas,
      async (key) => (raw[key] = await read(key)),
    );
    const a: Asset = { id, name, path, spine: res.rig };
    const { root } = rigNode(res.data, rigItem(a, 0, 0), a);
    try {
      root.scale.set(
        Math.min(1, 150 / Math.max(res.rig.width, res.rig.height)),
      );
      sources.set(
        id,
        (app.renderer.extract.canvas(root) as HTMLCanvasElement).toDataURL(),
      );
    } catch {
      sources.set(
        id,
        await readFile(
          new Blob([
            new Uint8Array(
              Object.entries(raw).find(([k]) => /\.(png|webp)$/i.test(k))![1],
            ),
          ]),
        ),
      );
    } finally {
      root.destroy({ children: true });
    }
    rigs.set(id, res);
    rigFiles.set(id, raw);
    return a;
  }
  async function importRigs(files: File[]) {
    const atlases = files.filter((f) => /\.atlas$/i.test(f.name));
    const skeletons = files.filter((f) => /\.(skel|json)$/i.test(f.name));
    if (!atlases.length || !skeletons.length)
      throw Error(
        "Select the Spine 4.2 JSON or SKEL, .atlas and all texture pages together.",
      );
    const list: Asset[] = [];
    for (const f of skeletons) {
      const name = f.name.replace(/\.[^.]+$/, "");
      const atlas =
        atlases.find((a) => a.name === name + ".atlas") ??
        (atlases.length === 1 ? atlases[0] : null);
      if (!atlas) throw Error("Choose one atlas for " + f.name);
      const id = crypto.randomUUID(),
        dir = "spine/" + id + "/";
      list.push(
        await registerRig(
          id,
          name,
          dir + f.name,
          dir + atlas.name,
          async (key) => {
            const file = files.find((f) => f.name === key.slice(dir.length));
            if (!file)
              throw Error("Missing Spine file: " + key.slice(dir.length));
            return new Uint8Array(await file.arrayBuffer());
          },
        ),
      );
    }
    return list;
  }
  const sources = new Map<string, string>();
  const images = new Map<string, HTMLImageElement>();
  const textures = new Map<string, Texture>();
  async function register(id: string, src: string) {
    const img = new Image();
    img.src = src;
    await img.decode();
    images.set(id, img);
    sources.set(id, src);
    textures.set(id, Texture.from(img));
    return img;
  }
  const fonts = new Map<
    string,
    { bytes: Uint8Array; page?: Uint8Array; release: () => void }
  >();
  async function registerFont(
    font: FontAsset,
    bytes: Uint8Array,
    page?: Uint8Array,
  ) {
    if (!bytes) throw Error("Missing " + font.path);
    const release = await installFont(font, bytes, page);
    fonts.get(font.id)?.release();
    fonts.set(font.id, { bytes, page, release });
  }
  function glyphs(f: FontAsset) {
    const font = Cache.get<BitmapFont>(f.id + "-bitmap");
    return Object.keys(font.chars)
      .filter((c) => c.trim())
      .sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!);
  }
  function fontPreview(f: FontAsset, letter?: string) {
    return (canvas: HTMLCanvasElement) => {
      const font = Cache.get<BitmapFont>(f.id + "-bitmap");
      const chars = letter
        ? [letter]
        : ["A", "b", "3"].every((c) => font.chars[c])
          ? ["A", "b", "3"]
          : ["1", "2", "3"].every((c) => font.chars[c])
            ? ["1", "2", "3"]
            : glyphs(f).slice(0, 3);
      canvas.width = 168;
      canvas.height = 112;
      const ctx = canvas.getContext("2d")!;
      const rects = chars.map((c) => font.chars[c].texture!.frame);
      const width = rects.reduce((sum, r) => sum + r.width, 0);
      const height = Math.max(...rects.map((r) => r.height));
      const scale = Math.min(152 / width, 92 / height);
      let x = (168 - width * scale) / 2;
      for (const r of rects) {
        ctx.drawImage(
          font.pages![0].texture.source.resource as HTMLImageElement,
          r.x,
          r.y,
          r.width,
          r.height,
          x,
          56 + (height / 2 - r.height) * scale,
          r.width * scale,
          r.height * scale,
        );
        x += r.width * scale;
      }
    };
  }
  function exportFont(f: FontAsset) {
    const entry = fonts.get(f.id)!;
    if (!f.page || !entry.page) return;
    const zip = zipSync(
      {
        [f.path.split("/").pop()!]: entry.bytes,
        [f.page.split("/").pop()!]: entry.page,
      },
      { level: 0 },
    );
    saveBlob(f.name + ".zip", new Blob([new Uint8Array(zip)]));
  }
  function prune(keep: Set<string>) {
    for (const id of audioBank.keys()) if (!keep.has(id)) audioBank.delete(id);
    for (const [id, r] of rigs)
      if (!keep.has(id)) {
        r.dispose();
        rigs.delete(id);
        rigFiles.delete(id);
        sources.delete(id);
      }
    for (const [id, t] of textures)
      if (!keep.has(id)) {
        t.destroy(true);
        textures.delete(id);
        images.delete(id);
        sources.delete(id);
      }
  }

  return {
    audioBank,
    importAudio,
    rigs,
    rigFiles,
    rigItem,
    registerRig,
    importRigs,
    sources,
    images,
    textures,
    register,
    fonts,
    registerFont,
    glyphs,
    fontPreview,
    exportFont,
    prune,
  };
}

export type AssetStore = ReturnType<typeof createAssets>;
