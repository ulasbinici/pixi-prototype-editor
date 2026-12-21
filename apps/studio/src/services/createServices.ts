import { Application } from "pixi.js";
import { createAssets } from "./assets/AssetStore";
import { createAtlas } from "./assets/atlas";
import { createRenderer } from "./renderer/EditorRenderer";
import { createProjectIO } from "./project/ProjectIO";

export function createServices() {
  const app = new Application();
  const assets = createAssets(app);
  const renderer = createRenderer(app, assets);
  const project = createProjectIO(assets);
  const atlas = createAtlas(assets);
  function dispose() {
    renderer.dispose();
    assets.prune(new Set());
    for (const font of assets.fonts.values()) font.release();
    assets.fonts.clear();
    if (app.renderer) app.destroy(true, { children: true });
  }
  return { app, assets, renderer, project, atlas, dispose };
}
