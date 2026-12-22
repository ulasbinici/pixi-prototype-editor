import type { ModuleId } from "@orbit/core";
import { providers } from "./providers";
type Libraries = {
  physics: typeof import("@dimforge/rapier2d-compat");
  audio: typeof import("@pixi/sound");
  spine: typeof import("@esotericsoftware/spine-pixi-v8");
};
export type RuntimePlugin<K extends ModuleId> = {
  id: K;
  load: () => Promise<Libraries[K]>;
};
export class RuntimePlugins {
  private loaders = new Map<ModuleId, () => Promise<unknown>>();
  private pending = new Map<ModuleId, Promise<unknown>>();
  private ready = new Map<ModuleId, unknown>();
  use<K extends ModuleId>(plugin: RuntimePlugin<K>) {
    if (this.loaders.has(plugin.id))
      throw Error("Duplicate plugin: " + plugin.id);
    this.loaders.set(plugin.id, plugin.load);
    return this;
  }
  async load<K extends ModuleId>(id: K): Promise<Libraries[K]> {
    const loader = this.loaders.get(id);
    if (!loader) throw Error("Module unavailable in this build: " + id);
    if (!this.pending.has(id))
      this.pending.set(
        id,
        Promise.resolve()
          .then(loader)
          .then(async (lib) => {
            if (id === "physics") await (lib as Libraries["physics"]).init();
            return lib;
          })
          .then(
            (lib) => {
              this.ready.set(id, lib);
              return lib;
            },
            (err) => {
              this.pending.delete(id);
              throw err;
            },
          ),
      );
    return this.pending.get(id) as Promise<Libraries[K]>;
  }
  get<K extends ModuleId>(id: K): Libraries[K] {
    if (!this.ready.has(id))
      throw Error("Load the " + id + " plugin before rendering");
    return this.ready.get(id) as Libraries[K];
  }
}
export const runtimePlugins = new RuntimePlugins();
providers(runtimePlugins);
