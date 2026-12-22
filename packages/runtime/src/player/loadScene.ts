import { runtimePlugins } from "../plugins";
import { activeModules } from "@orbit/core";
import { createAssetManager } from "../assets/AssetManager";
import { AudioPlayer } from "../audio/audio";
import { resolveSheets, type Scene } from "@orbit/core";
import { player } from "../player/player";

/** Load one scene and its resources. Call destroy() on the result when leaving the scene. */
export async function loadScene(
  url: string,
  assetBase?: string,
  local?: (path: string) => URL,
) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Cannot load scene");
  const scene: Scene = await response.json();
  await resolveSheets(scene, async (path) => {
    const res = await fetch(
      local?.(path) ?? new URL(path, assetBase ?? response.url),
    );
    if (!res.ok) throw Error("Missing " + path);
    return res.text();
  });
  await Promise.all(
    activeModules([scene]).map((id) => runtimePlugins.load(id)),
  );
  const assets = createAssetManager();
  const audio = new AudioPlayer();
  let view: ReturnType<typeof player>;
  try {
    await assets.load(scene, assetBase ?? response.url, local);
    view = player(
      {
        ...scene,
        items: scene.items.map((n) =>
          n.font && assets.families.has(n.font)
            ? { ...n, font: assets.families.get(n.font) }
            : n,
        ),
      },
      assets.textures,
      assets.rigs,
    );
  } catch (error) {
    assets.dispose();
    throw error;
  }
  view.timeline.eventCallback("onComplete", () => audio.stop());
  return {
    ...view,
    audioBank: assets.audioBank,
    scene,
    getAsset: (alias: string) => assets.resolve(scene, alias),
    play() {
      if (view.timeline.time() >= view.timeline.duration()) view.seek(0);
      view.timeline.play();
      return audio.play(scene, assets.audioBank, view.timeline.time());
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
      view.destroy();
      assets.dispose();
    },
  };
}
