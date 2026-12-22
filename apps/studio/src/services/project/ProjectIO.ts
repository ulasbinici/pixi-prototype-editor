import { baseGrid } from "../../editor/WorkspacePreferences.svelte";
import type { ModuleId } from "@orbit/core";
import { manifestName, remapReferences } from "@orbit/core";
import {
  tileRegions,
  serializeScene,
  buildProjectFiles,
  readProjectFiles as decodeProject,
  type Files,
} from "@orbit/core";
import { decodeAudio } from "@orbit/runtime";
import { parseRegions } from "@orbit/core";
import { atlasJSON, validateRegions, type Scene } from "@orbit/core";
import { unzipSync, zipSync, strToU8 } from "fflate";
import { saveBlob, readFile } from "../project/files";
import type { AssetStore } from "../assets/AssetStore";

export function createProjectIO({
  rigFiles,
  sources,
  fonts,
  audioBank,
  registerFont,
  registerRig,
  register,
}: AssetStore) {
  function sceneFiles(s: Scene, zip: boolean) {
    const { json, assets } = serializeScene(s);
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
  function projectFiles(
    scenes: Scene[],
    active: number,
    scripts: Record<string, string>,
    folder: boolean | { name: string; paths: string[] } = false,
    enabled: ModuleId[] = [],
    packageJson?: Record<string, unknown>,
  ) {
    return buildProjectFiles(
      (s) => sceneFiles(s, true),
      scenes,
      active,
      scripts,
      folder,
      enabled,
      packageJson,
    );
  }
  function writeSettings(files: Files, grid: object) {
    if (JSON.stringify(grid) === JSON.stringify(baseGrid)) return;
    const name = manifestName(Object.keys(files));
    const manifest = files[name]
      ? JSON.parse(new TextDecoder().decode(files[name]))
      : { version: 1, count: 1, active: 0, root: 0, files: Object.keys(files) };
    files[name] = strToU8(
      JSON.stringify({ ...manifest, editor: { grid } }, null, 2) + "\n",
    );
  }
  function download(
    s: Scene,
    zip: boolean,
    scenes: Scene[] = [s],
    scripts: Record<string, string> = {},
    enabled: ModuleId[] = [],
    packageJson?: Record<string, unknown>,
    grid?: object,
  ) {
    const files = zip
      ? projectFiles(
          scenes,
          scenes.indexOf(s),
          scripts,
          false,
          enabled,
          packageJson,
        )
      : sceneFiles(s, false);
    if (zip && grid) writeSettings(files, grid);
    saveBlob(
      zip ? s.name + ".zip" : "scene.json",
      zip
        ? new Blob([new Uint8Array(zipSync(files, { level: 0 }))])
        : new Blob([new Uint8Array(files["scene.json"])], {
            type: "application/json",
          }),
    );
  }
  async function openProject(file: File) {
    const files = unzipSync(new Uint8Array(await file.arrayBuffer()));
    return readProjectFiles(files);
  }
  async function readProjectFiles(files: Files) {
    const loaded = await decodeProject(files, hydrateScene);
    const bytes = files[manifestName(Object.keys(files))];
    return {
      ...loaded,
      editor: bytes
        ? JSON.parse(new TextDecoder().decode(bytes)).editor
        : undefined,
    };
  }
  async function hydrateScene(s: Scene, read: (path: string) => Uint8Array) {
    const nodes = [...s.items, ...(s.prefabs ?? []).flatMap((p) => p.items)];
    for (const f of s.fonts ?? [])
      await registerFont(f, read(f.path), f.page ? read(f.page) : undefined);
    for (const a of s.sounds ?? []) {
      const bytes = read(a.path);
      if (!bytes) throw Error("Missing " + a.path);
      const data = await decodeAudio(bytes, a.map ? read(a.map) : undefined);
      const id = crypto.randomUUID();
      for (const c of s.audioClips ?? []) if (c.asset === a.id) c.asset = id;
      for (const item of nodes)
        for (const b of item.components ?? []) {
          if (b.component) {
            remapReferences(b.values, "AudioClip", new Map([[a.id, id]]));
            continue;
          }
          for (const [key, v] of Object.entries(b.values))
            if (typeof v === "string" && v.startsWith(a.id + "/"))
              b.values[key] = id + v.slice(a.id.length);
        }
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
      for (const node of nodes)
        if (node.asset === a.id && node.tilemap && !a.frames)
          tileRegions(a, node.tilemap, img.width, img.height);
      replacements.set(a.id, key);
      a.id = key;
    }
    for (const item of nodes)
      for (const b of item.components ?? [])
        remapReferences(b.values, "Asset", replacements);
    for (const i of nodes) {
      if (!i.group && i.asset) i.asset = replacements.get(i.asset)!;
      for (const c of i.nativeComponents ?? [])
        if (c.type === "orbit.particles" && c.properties.texture) {
          const key = replacements.get(c.properties.texture);
          if (!key) throw Error("Missing particle texture on " + i.name);
          c.properties.texture = key;
        }
    }
  }

  return {
    writeSettings,
    sceneFiles,
    projectFiles,
    download,
    openProject,
    readProjectFiles,
  };
}
