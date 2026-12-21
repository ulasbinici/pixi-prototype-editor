import type { ConfigValue } from "../scene/model";

export function validConfig(value: unknown, depth = 0): boolean {
  if (depth > 16) return false;
  if (Array.isArray(value))
    return (
      value.length <= 1024 && value.every((x) => validConfig(x, depth + 1))
    );
  if (value && typeof value === "object")
    return Object.entries(value).every(
      ([key, v]) =>
        !["__proto__", "constructor", "prototype"].includes(key) &&
        validConfig(v, depth + 1),
    );
  return (
    typeof value === "boolean" ||
    typeof value === "string" ||
    Number.isFinite(value)
  );
}

/** SDK references carry a type so matching labels stay unchanged during import or paste. */
export function remapReferences(
  value: ConfigValue,
  kind: "Asset" | "SceneObject" | "AudioClip" | "Spine",
  ids: Map<string, string>,
) {
  if (!value || typeof value !== "object") return;
  if (
    !Array.isArray(value) &&
    value.$ref === kind &&
    typeof value.id === "string"
  ) {
    const split = kind === "AudioClip" ? value.id.indexOf("/") : -1;
    const id = split < 0 ? value.id : value.id.slice(0, split);
    const next = ids.get(id);
    if (next) value.id = next + (split < 0 ? "" : value.id.slice(split));
    return;
  }
  for (const child of Object.values(value)) remapReferences(child, kind, ids);
}
