import {
  decodeAudio,
  parseRegions,
  audioFormat,
  type AudioData,
  type SoundAsset,
} from "./audio";
export const audioBank = new Map<string, AudioData>();
export async function importAudio(files: File[]) {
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
import { world, drawOrder, ancestors, subtree, matrix } from "./scene";
import type { Item } from "./runtime";
import { Application, Texture, Cache, type BitmapFont } from "pixi.js";
import {
  atlasJSON,
  resolveSheets,
  makeText,
  installFont,
  type FontAsset,
  player,
  geometry,
  sequenceAt,
  check,
  validateRegions,
  type Scene,
} from "./runtime";
import { unzipSync, zipSync, strToU8, strFromU8 } from "fflate";

import { readRig, rigNode, type Resource } from "./spine";
import { playback, type Asset } from "./runtime";
import { sprite } from "./demo";
const rigs = new Map<string, Resource>();
const rigFiles = new Map<string, Record<string, Uint8Array>>();
export function rigItem(a: Asset, x: number, y: number) {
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
    root.scale.set(Math.min(1, 150 / Math.max(res.rig.width, res.rig.height)));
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
export async function importRigs(files: File[]) {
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
export const app = new Application();
export const sources = new Map<string, string>();
export const images = new Map<string, HTMLImageElement>();
const textures = new Map<string, Texture>();
let view: ReturnType<typeof player> | undefined;
export async function register(id: string, src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  images.set(id, img);
  sources.set(id, src);
  textures.set(id, Texture.from(img));
  return img;
}
export function refresh(s: Scene, debug?: string) {
  view?.destroy();
  app.renderer.resize(s.width, s.height);
  app.renderer.background.color = s.background;
  view = player(s, textures, rigs, debug);
  app.stage.addChild(view.container);
}
export type ScriptPose = {
  x: number;
  y: number;
  rotation: number;
  alpha: number;
};
export type ScriptAnimation = {
  name: string;
  speed: number;
  start: number;
  duration: number;
  loop: boolean;
};
export function render(
  time: number,
  solo?: string,
  soloTime = 0,
  offsets?: Map<string, ScriptPose>,
  actions?: Map<string, ScriptAnimation>,
) {
  if (!view) return;
  view.seek(time, solo, soloTime);
  offsets?.forEach((offset, id) => {
    const node = view?.nodes.get(id);
    if (!node) return;
    node.x += offset.x;
    node.y += offset.y;
    node.angle += offset.rotation;
    node.alpha *= offset.alpha;
  });
  actions?.forEach((a, id) => {
    const t = (time - a.start) * a.speed;
    if (a.loop || t < a.duration) view?.overrides.get(id)?.(t, a.name, a.loop);
  });
  app.render();
}
export function hit(s: Scene, x: number, y: number) {
  return drawOrder(s)
    .reverse()
    .find((node) => {
      if ([node, ...ancestors(s, node)].some((n) => !n.visible || n.locked))
        return false;
      const p = matrix(world(s, node.id)).applyInverse({ x, y });
      const [w, h] = dimensions(s, node);
      const u = p.x / w + node.anchorX,
        v = p.y / h + node.anchorY;
      return u >= 0 && u <= 1 && v >= 0 && v <= 1;
    });
}
export function bounds(s: Scene, item: Item, relative = false) {
  const inverse = relative ? matrix(world(s, item.id)).invert() : null;
  const points = subtree(s, [item.id])
    .filter((i) => !i.group)
    .flatMap((i) => {
      const w = world(s, i.id),
        [width, height] = dimensions(s, i);
      return [0, 1].flatMap((x) =>
        [0, 1].map((y) =>
          (inverse ? inverse.clone().append(matrix(w)) : matrix(w)).apply({
            x: (x - i.anchorX) * width,
            y: (y - i.anchorY) * height,
          }),
        ),
      );
    });
  if (!points.length)
    points.push(matrix(world(s, item.id)).apply({ x: 0, y: 0 }));
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...ys),
    bottom = Math.max(...ys);
  return {
    left,
    right,
    top,
    bottom,
    width: right - left,
    height: bottom - top,
    x: (left + right) / 2,
    y: (top + bottom) / 2,
  };
}
function dimensions(s: Scene, i: Item) {
  if (i.text !== undefined) {
    const text = makeText(i);
    const size = [Math.max(1, text.width), Math.max(1, text.height)];
    text.destroy();
    return size;
  }
  if (i.shape) return geometry(i);
  const rig = s.assets.find((a) => a.id === i.asset)?.spine;
  if (rig) return [rig.width, rig.height];
  if (i.frame) {
    const key = i.playback
      ? sequenceAt(
          s.assets.find((a) => a.id === i.asset)!,
          i.playback,
          0,
        ).key
      : i.frame;
    const frame = s.assets
      .find((a) => a.id === i.asset)!
      .frames!.find((f) => f.name === key)!;
    return [frame.width, frame.height];
  }
  const t = textures.get(i.asset)!;
  return [t.width, t.height];
}
const fonts = new Map<
  string,
  { bytes: Uint8Array; page?: Uint8Array; release: () => void }
>();
export async function registerFont(
  font: FontAsset,
  bytes: Uint8Array,
  page?: Uint8Array,
) {
  if (!bytes) throw Error("Missing " + font.path);
  const release = await installFont(font, bytes, page);
  fonts.get(font.id)?.release();
  fonts.set(font.id, { bytes, page, release });
}
export function glyphs(f: FontAsset) {
  const font = Cache.get<BitmapFont>(f.id + "-bitmap");
  return Object.keys(font.chars)
    .filter((c) => c.trim())
    .sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!);
}
export function fontPreview(f: FontAsset, letter?: string) {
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
export function exportFont(f: FontAsset) {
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
function sceneFiles(s: Scene, zip: boolean) {
  check(s);
  const assets = s.assets.map(({ frames, animations, ...asset }) =>
    frames
      ? { ...asset, path: asset.path.replace(/\.(png|webp)$/i, ".json") }
      : asset,
  );
  if (new Set(assets.map((a) => a.path)).size !== assets.length)
    throw Error("Duplicate asset path");
  const json = JSON.stringify(
    { ...s, assets, sounds: s.sounds?.map(({ regions, ...asset }) => asset) },
    null,
    2,
  );
  const files: Record<string, Uint8Array> = { "scene.json": strToU8(json) };
  if (zip)
    for (const [index, a] of s.assets.entries()) {
      if (a.spine) {
        Object.assign(files, rigFiles.get(a.id));
        continue;
      }
      if (a.frames)
        files[assets[index].path] = strToU8(
          atlasJSON(a, a.path.slice("assets/".length)),
        );
      const src = sources.get(a.id);
      if (!src) throw Error("Missing " + a.name);
      files[a.path] = Uint8Array.from(atob(src.split(",")[1]), (ch) =>
        ch.charCodeAt(0),
      );
    }
  if (zip)
    for (const f of s.fonts ?? []) {
      const entry = fonts.get(f.id)!;
      files[f.path] = entry.bytes;
      if (f.page) files[f.page] = entry.page!;
    }
  if (zip)
    for (const asset of s.sounds ?? []) {
      const data = audioBank.get(asset.id)!;
      files[asset.path] = data.bytes;
      if (asset.map) files[asset.map] = data.json!;
    }
  return files;
}
export function projectFiles(
  scenes: Scene[],
  active: number,
  scripts: Record<string, string>,
  folder = false,
) {
  const root = folder ? 0 : active;
  const files = sceneFiles(scenes[root], true);
  for (const [name, code] of Object.entries(scripts))
    files["scripts/" + name] = strToU8(code);
  scenes.forEach((doc, index) => {
    if (index === root) return;
    for (const [path, bytes] of Object.entries(sceneFiles(doc, true)))
      files[`scenes/${index}/${path}`] = bytes;
  });
  if (folder || scenes.length > 1)
    files["project.json"] = strToU8(
      JSON.stringify(
        {
          version: 1,
          active,
          count: scenes.length,
          root,
          files: Object.keys(files),
        },
        null,
        2,
      ),
    );
  return files;
}
export function download(
  s: Scene,
  zip: boolean,
  scenes: Scene[] = [s],
  scripts: Record<string, string> = {},
) {
  const files = zip
    ? projectFiles(scenes, scenes.indexOf(s), scripts)
    : sceneFiles(s, false);
  saveBlob(
    zip ? s.name + ".zip" : "scene.json",
    zip
      ? new Blob([new Uint8Array(zipSync(files, { level: 0 }))])
      : new Blob([new Uint8Array(files["scene.json"])], {
          type: "application/json",
        }),
  );
}
export function saveBlob(name: string, blob: Blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
export function readFile(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error("File read failed"));
    reader.readAsDataURL(file);
  });
}
export async function openProject(file: File) {
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
  return readProjectFiles(files);
}
export async function readProjectFiles(files: Record<string, Uint8Array>) {
  const {
    version,
    active,
    count,
    root = active,
  } = files["project.json"]
    ? JSON.parse(strFromU8(files["project.json"]))
    : { version: 1, active: 0, count: 1 };
  if (
    version !== 1 ||
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > Object.keys(files).length ||
    !Number.isSafeInteger(active) ||
    !Number.isSafeInteger(root) ||
    root < 0 ||
    root >= count ||
    active < 0 ||
    active >= count
  )
    throw Error("Invalid project manifest");
  const scenes: Scene[] = [];
  for (let i = 0; i < count; i++) {
    const prefix = i === root ? "" : `scenes/${i}/`;
    const doc = await readScene((path) => files[prefix + path]);
    check(doc);
    scenes.push(doc);
  }
  const scripts: Record<string, string> = {};
  for (const [path, bytes] of Object.entries(files)) {
    if (/^scripts\/[A-Za-z_]\w*\.ts$/.test(path))
      scripts[path.slice(8)] = strFromU8(bytes);
  }
  return { scenes, active, scripts };
}
async function readScene(read: (path: string) => Uint8Array) {
  const s: Scene = JSON.parse(strFromU8(read("scene.json")));
  await resolveSheets(s, async (path) => {
    if (!read(path)) throw Error("Missing " + path);
    return strFromU8(read(path));
  });
  for (const f of s.fonts ?? [])
    await registerFont(f, read(f.path), f.page ? read(f.page) : undefined);
  for (const a of s.sounds ?? []) {
    const bytes = read(a.path);
    if (!bytes) throw Error("Missing " + a.path);
    const data = await decodeAudio(bytes, a.map ? read(a.map) : undefined);
    const id = crypto.randomUUID();
    for (const c of s.audioClips ?? []) if (c.asset === a.id) c.asset = id;
    for (const item of s.items)
      for (const b of item.components ?? [])
        for (const [key, v] of Object.entries(b.values))
          if (typeof v === "string" && v.startsWith(a.id + "/"))
            b.values[key] = id + v.slice(a.id.length);
    a.id = id;
    a.duration = data.buffer.duration;
    a.regions = parseRegions(data.json, a.duration);
    audioBank.set(id, data);
  }
  const replacements = new Map<string, string>();
  for (const a of s.assets) {
    if (!read(a.path)) throw Error("Missing " + a.path);
    const key = crypto.randomUUID();
    if (a.spine) {
      const asset = await registerRig(
        key,
        a.name,
        a.path,
        a.spine.atlas,
        async (k) => {
          if (!read(k)) throw Error("Missing " + k);
          return read(k);
        },
      );
      replacements.set(a.id, key);
      Object.assign(a, asset);
      continue;
    }
    const type = a.path.toLowerCase().endsWith(".png")
      ? "image/png"
      : "image/webp";
    const img = await register(
      key,
      await readFile(new Blob([new Uint8Array(read(a.path))], { type })),
    );
    if (a.frames) validateRegions(a.frames, img.width, img.height);
    replacements.set(a.id, key);
    a.id = key;
  }
  for (const i of s.items)
    if (!i.group && i.asset) i.asset = replacements.get(i.asset)!;
  return s;
}
export function prune(keep: Set<string>) {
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
