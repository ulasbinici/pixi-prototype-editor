import { AudioPlayer, decodeAudio, type AudioData } from "../audio/audio";
import { readRig, type Resource } from "../components/spine";
import { duration, resolveSheets, type Scene } from "@orbit/core";
import { Texture } from "pixi.js";
import { installFont } from "../assets/fonts";
import { player } from "../player/player";

/** Load one scene and its resources. Call destroy() on the result when leaving the scene. */
export async function loadScene(url: string, assetBase?: string) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Cannot load scene");
  const scene: Scene = await response.json();
  await resolveSheets(scene, async (path) => {
    const res = await fetch(new URL(path, assetBase ?? response.url));
    if (!res.ok) throw Error("Missing " + path);
    return res.text();
  });
  const release = await Promise.all(
    (scene.fonts ?? []).map(async (f) => {
      if (
        !/^fonts\/(?:[\w-]+\/)?[\w-]+\.(ttf|otf|woff2?|fnt)$/i.test(f.path) ||
        (f.page && !/^fonts\/(?:[\w-]+\/)?[\w-]+\.png$/i.test(f.page))
      )
        throw Error("Invalid font path");
      const res = await fetch(new URL(f.path, assetBase ?? response.url));
      if (!res.ok) throw Error("Missing " + f.path);
      const page = f.page
        ? await fetch(new URL(f.page, assetBase ?? response.url))
        : null;
      if (page && !page.ok) throw Error("Missing " + f.page);
      return installFont(
        f,
        new Uint8Array(await res.arrayBuffer()),
        page ? new Uint8Array(await page.arrayBuffer()) : undefined,
      );
    }),
  );
  const rigs = new Map<string, Resource>();
  const textures = new Map<string, Texture>();
  await Promise.all(
    scene.assets.map(async (a) => {
      if (a.spine) {
        const res = await readRig(a.path, a.spine.atlas, async (path) => {
          const r = await fetch(new URL(path, assetBase ?? response.url));
          if (!r.ok) throw Error("Missing " + path);
          return new Uint8Array(await r.arrayBuffer());
        });
        rigs.set(a.id, res);
        a.spine = res.rig;
        return;
      }
      const image = new Image();
      image.src = new URL(a.path, assetBase ?? response.url).href;
      await image.decode();
      textures.set(a.id, Texture.from(image));
    }),
  );
  const bank = new Map<string, AudioData>();
  for (const asset of scene.sounds ?? []) {
    const res = await fetch(new URL(asset.path, assetBase ?? response.url));
    if (!res.ok) throw Error("Missing " + asset.path);
    bank.set(
      asset.id,
      await decodeAudio(new Uint8Array(await res.arrayBuffer())),
    );
  }
  const audio = new AudioPlayer();
  const view = player(scene, textures, rigs);
  view.timeline.eventCallback("onComplete", () => audio.stop());
  return {
    ...view,
    scene,
    play() {
      if (view.timeline.time() >= view.timeline.duration()) view.seek(0);
      view.timeline.play();
      return audio.play(scene, bank, view.timeline.time());
    },
    pause() {
      view.timeline.pause();
      audio.stop();
    },
    stop() {
      view.timeline.pause();
      audio.stop();
      view.seek(0);
    },
    seek(t: number) {
      view.timeline.pause();
      audio.stop();
      view.seek(t);
    },
    destroy() {
      audio.stop();
      bank.clear();
      view.destroy();
      rigs.forEach((r) => r.dispose());
      release.forEach((fn) => fn());
      textures.forEach((t) => t.destroy(true));
    },
  };
}
