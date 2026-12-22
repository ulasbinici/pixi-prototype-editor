import { ComponentRegistry, resolveValue } from "@orbit/sdk";
import type { Scene } from "@orbit/core";
import type { Sources } from "./model";
export async function prepare(
  scene: Scene,
  sources: Sources,
  inspect: typeof import("./ide").inspect,
) {
  const code: Sources = {};
  const bindings = [];
  const registry = new ComponentRegistry();
  const names = new Set(
    scene.items.flatMap(
      (i) => i.components?.filter((b) => b.enabled).map((b) => b.script) ?? [],
    ),
  );
  for (const script of names) {
    if (!Object.hasOwn(sources, script))
      throw Error("Missing script: " + script);
    const { js, errors, plugin } = await inspect(script, sources[script]);
    if (errors.length || !js)
      throw Error(errors.join("\n") || "Empty script: " + script);
    registry.register(script, plugin);
    code[script] = js;
    for (const item of scene.items)
      for (const [index, b] of (item.components ?? []).entries()) {
        if (!b.enabled || b.script !== script) continue;
        const schema = registry.resolve(b);
        if (!schema)
          throw Error("Missing component: " + script + " / " + b.component);
        bindings.push({
          component: b.component,
          index,
          script,
          id: item.id,
          name: item.name,
          fields: schema.fields.map((f) => ({
            ...f,
            value: b.component
              ? resolveValue(f, b.values[f.name])
              : Object.hasOwn(b.values, f.name)
                ? b.values[f.name]
                : undefined,
          })),
        });
      }
  }
  return {
    code,
    bindings,
    resources: {
      items: scene.items.map(
        ({ id, name, text, nativeComponents, x, y, prefab, parent }) => ({
          x,
          y,
          parentId: parent,
          prefabId: !parent ? prefab?.id : undefined,
          id,
          name,
          text,
          nativeComponents,
        }),
      ),
      assets: scene.assets.map(({ id, name, path }) => ({ id, name, path })),
    },
  };
}
