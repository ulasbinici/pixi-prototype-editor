import { checkNative } from "../components/native";
import { validateTilemap } from "./tilemap";
import { validateCamera } from "./camera";
import { validateRope } from "../mesh/rope";
import { assetManifest } from "../assets/manifest";
import { validateMotion } from "../animation/path";
import { validConfig } from "../components/config";
import { channels, type Scene } from "./model";
import { tree } from "./graph";
import { modes } from "../animation/playback";
import { checkSounds } from "../assets/audio";
import { validateAnimations, validateRegions } from "../assets/atlas";
export const safePath = (path: string) =>
  /^spine\/(?:[\w-]+\/)+[\w .-]+\.(json|skel)$/i.test(path);
export function check(s: Scene) {
  for (const i of s.items) checkNative(i, s.assets);
  validateCamera(s);
  checkSounds(s);
  assetManifest(s);
  const idsByPrefab = new Map<string, Set<string>>();
  for (const p of s.prefabs ?? []) {
    if (
      !p.id ||
      typeof p.id !== "string" ||
      idsByPrefab.has(p.id) ||
      !Array.isArray(p.items) ||
      !Array.isArray(p.clips) ||
      p.items.filter((i) => !i.parent).length !== 1 ||
      p.items.some((i) => i.prefab)
    )
      throw Error("Invalid prefab");
    idsByPrefab.set(p.id, new Set(p.items.map((i) => i.id)));
    check({
      ...s,
      camera: undefined,
      activeCamera: undefined,
      prefabs: undefined,
      items: p.items,
      clips: p.clips,
    });
  }
  const linked = new Set<string>();
  for (const { prefab: p } of s.items)
    if (p) {
      const key = JSON.stringify([p.id, p.instance, p.key]);
      if (
        !idsByPrefab.get(p.id)?.has(p.key) ||
        typeof p.instance !== "string" ||
        !p.instance ||
        linked.has(key)
      )
        throw Error("Invalid prefab link");
      linked.add(key);
    }
  for (const item of s.items) {
    if (item.tilemap !== undefined) validateTilemap(item, s);
    if (item.rope !== undefined) validateRope(item, s);
    if (item.motion !== undefined) validateMotion(item.motion);
    if (item.components === undefined) continue;
    if (
      !Array.isArray(item.components) ||
      item.components.some(
        (b) =>
          !b ||
          typeof b.script !== "string" ||
          !/^(?:[A-Za-z_]\w*\/)*[A-Za-z_]\w*\.ts$/.test(b.script) ||
          typeof b.enabled !== "boolean" ||
          !b.values ||
          typeof b.values !== "object" ||
          Array.isArray(b.values) ||
          (b.component !== undefined &&
            (typeof b.component !== "string" ||
              !/^[A-Za-z_]\w*$/.test(b.component))) ||
          !validConfig(b.values),
      )
    )
      throw Error("Invalid components on " + item.name);
  }
  for (const a of s.assets) validateAnimations(a);
  for (const i of s.items)
    if (i.playback) {
      const p = i.playback,
        asset = s.assets.find((a) => a.id === i.asset),
        rig = asset?.spine,
        anim = rig?.clips ?? asset?.animations;
      const valid = (name: string) => anim && Object.hasOwn(anim, name);
      if (
        !valid(p.name) ||
        (rig &&
          (!Number.isFinite(p.mix ?? 0) ||
            (p.mix ?? 0) < 0 ||
            !Number.isInteger(p.track ?? 0) ||
            (p.track ?? 0) < 0 ||
            (p.track ?? 0) > 31)) ||
        (p.skin !== undefined && !rig?.skins.includes(p.skin)) ||
        !Number.isFinite(p.fps) ||
        p.fps <= 0 ||
        !Number.isFinite(p.speed) ||
        p.speed <= 0 ||
        !Number.isFinite(p.start) ||
        p.start < 0 ||
        !Number.isInteger(p.initial) ||
        p.initial < 0 ||
        p.cues.some(
          (c, j) =>
            (c.name === undefined &&
              c.speed === undefined &&
              c.skin === undefined &&
              c.frame === undefined) ||
            (c.skin !== undefined && !rig?.skins.includes(c.skin)) ||
            (rig && c.frame !== undefined) ||
            (c.name !== undefined && !valid(c.name)) ||
            (c.mode !== undefined &&
              (!c.name || !Object.hasOwn(modes, c.mode))) ||
            (c.clipSpeed !== undefined &&
              (!c.name || !Number.isFinite(c.clipSpeed) || c.clipSpeed <= 0)) ||
            (c.speed !== undefined &&
              (!Number.isFinite(c.speed) || c.speed <= 0)) ||
            !Number.isFinite(c.time) ||
            c.time < 0 ||
            (j > 0 && p.cues[j - 1].time >= c.time) ||
            (c.frame != null && (!Number.isInteger(c.frame) || c.frame < 0)),
        )
      )
        throw Error("Invalid animated sprite");
    }
  for (const a of s.assets) if (a.frames) validateRegions(a.frames);
  const ids = new Set(s.items.map((i) => i.id));
  const layers = new Set(s.layers?.map((l) => l.id));
  if (
    ids.size !== s.items.length ||
    tree(s).length !== s.items.length ||
    layers.size !== (s.layers?.length ?? 0) ||
    s.items.some(
      (i) => !i.id || (i.layer !== undefined && !layers.has(i.layer)),
    )
  )
    throw Error("Invalid hierarchy or render layer");
  if (
    s.version !== 1 ||
    ![s.width, s.height].every(
      (n) => Number.isInteger(n) && n > 0 && n <= 4096,
    ) ||
    ids.size !== s.items.length ||
    new Set(s.assets.map((a) => a.id)).size !== s.assets.length ||
    s.assets.some((a) =>
      a.spine
        ? !safePath(a.path)
        : !/^assets\/(?:[\w-]+\/)*[\w.-]+\.(png|webp)$/i.test(a.path),
    ) ||
    s.items.some(
      (i) =>
        (!i.tilemap &&
          !i.group &&
          !i.rope &&
          !i.shape &&
          i.text === undefined &&
          !s.assets.some(
            (a) =>
              a.id === i.asset &&
              (!a.spine || !!i.playback) &&
              (a.frames
                ? a.frames.some((f) => f.name === i.frame)
                : i.frame === undefined),
          )) ||
        ![
          i.stretchX ?? 1,
          i.stretchY ?? 1,
          i.skewX ?? 0,
          i.pivotX ?? 0,
          i.pivotY ?? 0,
          i.x,
          i.y,
          i.scale,
          i.rotation,
          i.alpha,
          i.anchorX,
          i.anchorY,
        ].every(Number.isFinite),
    ) ||
    s.clips.some(
      (c) =>
        !ids.has(c.target) ||
        !channels(s.items.find((i) => i.id === c.target)).includes(c.field) ||
        ![c.start, c.duration, c.to].every(Number.isFinite) ||
        c.duration <= 0 ||
        c.start < 0,
    )
  )
    throw Error("Invalid scene or unsupported version");
  for (const c of s.clips)
    if (
      s.clips.some(
        (b) =>
          b !== c &&
          c.target === b.target &&
          c.field === b.field &&
          c.start < b.start + b.duration - 1e-7 &&
          b.start < c.start + c.duration - 1e-7,
      )
    )
      throw Error("Clips on the same property cannot overlap");
}
