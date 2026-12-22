import type { RuntimePlugins } from "./plugins";
export function providers(registry: RuntimePlugins) {
  registry.use({
    id: "physics",
    load: () => import("@dimforge/rapier2d-compat"),
  });
  registry.use({ id: "audio", load: () => import("@pixi/sound") });
  registry.use({
    id: "spine",
    load: () => import("@esotericsoftware/spine-pixi-v8"),
  });
}
