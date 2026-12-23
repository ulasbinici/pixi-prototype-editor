import { Assets, Texture, type BitmapFont } from "pixi.js";
import { assetManifest, type Scene, type FontAsset } from "@orbit/core";
import { readRig, type Resource } from "../components/spine";
import { decodeAudio, type AudioData } from "../audio/audio";
import { installFont } from "./fonts";

export function createAssetManager() {
  const families = new Map<string, string>();
  // Unique URLs keep a player's unload from destroying another player's textures.
  const loaded = new Map<string, string>();
  async function loadTexture(id: string, url: URL) {
    const response = await fetch(url);
    if (!response.ok) throw Error("Missing " + url.pathname);
    const src = URL.createObjectURL(await response.blob());
    try {
      const texture = await Assets.load<Texture>({ src, parser: "texture" });
      if (!texture) throw Error("Invalid texture " + url.pathname);
      loaded.set(id, src);
      textures.set(id, texture);
    } finally {
      URL.revokeObjectURL(src);
    }
  }
  const textures = new Map<string, Texture>();
  const audioBank = new Map<string, AudioData>();
  const rigs = new Map<string, Resource>();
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
  function bitmap(id: string) {
    return Assets.get<BitmapFont>(id);
  }
  async function register(id: string, src: string) {
    const image = new Image();
    image.src = src;
    await image.decode();
    textures.set(id, Texture.from(image));
    return image;
  }
  function prune(keep: Set<string>) {
    for (const id of audioBank.keys()) if (!keep.has(id)) audioBank.delete(id);
    for (const [id, r] of rigs)
      if (!keep.has(id)) {
        r.dispose();
        rigs.delete(id);
      }
    for (const [id, t] of textures)
      if (!keep.has(id)) {
        const src = loaded.get(id);
        if (src) {
          void Assets.unload(src);
          loaded.delete(id);
        } else t.destroy(true);
        textures.delete(id);
      }
    for (const [id, family] of families) if (!keep.has(id)) families.delete(id);
    const retained = new Set(families.values());
    for (const [id, f] of fonts)
      if (!keep.has(id) && !retained.has(id)) {
        f.release();
        fonts.delete(id);
      }
  }
  function resolve(scene: Scene, alias: string) {
    const entry = assetManifest(scene).find((a) => a.alias === alias);
    if (!entry) return;
    const id = entry.id;
    return (
      textures.get(id) ??
      rigs.get(id) ??
      audioBank.get(id) ??
      (fonts.has(families.get(id) ?? id)
        ? { family: families.get(id) ?? id }
        : undefined)
    );
  }
  async function load(
    scene: Scene,
    base: string,
    local?: (path: string) => URL,
  ) {
    const read = async (path: string) => {
      const res = await fetch(local?.(path) ?? new URL(path, base));
      if (!res.ok) throw Error("Missing " + path);
      return new Uint8Array(await res.arrayBuffer());
    };
    const results = await Promise.allSettled([
      ...(scene.fonts ?? []).map(async (f) => {
        if (
          !/^fonts\/(?:[\w-]+\/)*[\w-]+\.(ttf|otf|woff2?|fnt)$/i.test(f.path) ||
          (f.page && !/^fonts\/(?:[\w-]+\/)*[\w-]+\.png$/i.test(f.page))
        )
          throw Error("Invalid font path");
        const family = "Orbit-" + crypto.randomUUID();
        families.set(f.id, family);
        await registerFont(
          { ...f, id: family },
          await read(f.path),
          f.page ? await read(f.page) : undefined,
        );
      }),
      ...scene.assets.map(async (a) => {
        if (a.spine) {
          const r = await readRig(a.path, a.spine.atlas, read);
          rigs.set(a.id, r);
          a.spine = r.rig;
        } else
          await loadTexture(a.id, local?.(a.path) ?? new URL(a.path, base));
      }),
      ...(scene.sounds ?? []).map(async (a) => {
        audioBank.set(a.id, await decodeAudio(await read(a.path)));
      }),
    ]);
    const failure = results.find((r) => r.status === "rejected");
    if (failure) throw failure.reason;
  }
  return {
    families,
    textures,
    rigs,
    audioBank,
    fonts,
    registerFont,
    bitmap,
    register,
    resolve,
    load,
    prune,
    dispose: () => prune(new Set()),
  };
}
