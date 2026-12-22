import type { Binding, ConfigValue } from "@orbit/core";

export interface FieldSpec {
  name: string;
  kind: string;
  target?: "text";
  value: ConfigValue;
  min?: number;
  max?: number;
  step?: number;
  fields?: FieldSpec[];
  element?: FieldSpec;
}
export type Schema = {
  name: string;
  category: string;
  fields: FieldSpec[];
  actions: string[];
  legacy?: boolean;
};
export type Plugin = { name: string; components: Schema[]; error?: string };

/** File names namespace components so two projects or plugins can reuse a name. */
export class ComponentRegistry {
  private plugins = new Map<string, Plugin>();
  register(file: string, plugin: Plugin) {
    const keys = new Set<string>();
    for (const c of plugin.components) {
      if (
        typeof c.name !== "string" ||
        !/^[a-z_]\w*$/i.test(c.name) ||
        keys.has(c.name)
      )
        throw Error("Invalid or duplicate component: " + c.name);
      keys.add(c.name);
    }
    this.plugins.set(file, plugin);
  }
  resolve(binding: Pick<Binding, "script" | "component">) {
    return this.plugins
      .get(binding.script)
      ?.components.find((c) =>
        binding.component ? c.name === binding.component : c.legacy,
      );
  }
  entries() {
    return Array.from(this.plugins, ([script, plugin]) =>
      plugin.components.map((schema) => ({
        script,
        plugin: plugin.name,
        schema,
      })),
    ).flat();
  }
}
export function referenceId(value: ConfigValue | undefined) {
  return typeof value === "string"
    ? value
    : value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        typeof value.id === "string"
      ? value.id
      : "";
}
export function resolveValue(
  spec: FieldSpec,
  saved?: ConfigValue,
): ConfigValue {
  const v = saved ?? spec.value;
  if (spec.kind === "Group") {
    const source = typeof v === "object" && !Array.isArray(v) ? v : {};
    return Object.fromEntries(
      spec.fields!.map((f) => [
        f.name,
        resolveValue(
          f,
          Object.hasOwn(source, f.name) ? source[f.name] : undefined,
        ),
      ]),
    );
  }
  if (spec.kind === "Array")
    return Array.isArray(v) ? v.map((x) => resolveValue(spec.element!, x)) : [];
  if (spec.kind === "Number") {
    if (typeof v !== "number" || !Number.isFinite(v)) return spec.value;
    return Math.min(spec.max ?? Infinity, Math.max(spec.min ?? -Infinity, v));
  }
  if (["Asset", "SceneObject", "Spine", "AudioClip"].includes(spec.kind)) {
    const id = referenceId(v);
    return typeof spec.value === "string" ? id : { $ref: spec.kind, id };
  }
  return typeof v === typeof spec.value ? v : spec.value;
}
