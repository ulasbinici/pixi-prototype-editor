import type { ConfigValue, Item, Scene } from "@orbit/core";

export function selectedResource(s: Scene, id: string) {
  if (!id) return;
  const prefab = s.prefabs?.find((p) => p.id === id);
  if (prefab)
    return {
      kind: "prefabs" as const,
      name: prefab.items.find((i) => !i.parent)!.name,
      id,
    };
  for (const kind of ["assets", "sounds", "fonts"] as const) {
    const entry = s[kind]?.find((a) => a.id === id);
    if (entry) return { kind, name: entry.name, id };
  }
}

type Resource = NonNullable<ReturnType<typeof selectedResource>>;

function references(value: ConfigValue, resource: Resource): boolean {
  if (!value || typeof value !== "object") return false;
  if (!Array.isArray(value) && typeof value.id === "string") {
    if (value.$ref === "Asset")
      return resource.kind === "assets" && value.id === resource.id;
    if (value.$ref === "AudioClip")
      return (
        resource.kind === "sounds" && value.id.split("/")[0] === resource.id
      );
  }
  return Object.values(value).some((child) => references(child, resource));
}

export function assetUsers(s: Scene, resource: Resource) {
  const { kind, id } = resource;
  const users = new Set<string>();
  if (kind === "prefabs") return [];
  function uses(n: Item) {
    return (
      (kind === "assets" &&
        (n.asset === id ||
          n.nativeComponents?.some(
            (c) => c.type === "orbit.particles" && c.properties.texture === id,
          ))) ||
      (kind === "fonts" && n.font === id) ||
      n.components?.some((b) =>
        b.component
          ? references(b.values, resource)
          : Object.values(b.values).some(
              (v) =>
                v === id ||
                (kind === "sounds" &&
                  typeof v === "string" &&
                  v.startsWith(id + "/")),
            ),
      )
    );
  }
  for (const item of s.items) if (uses(item)) users.add(item.name);
  for (const p of s.prefabs ?? [])
    if (p.items.some(uses))
      users.add("Prefab · " + p.items.find((i) => !i.parent)!.name);
  if (kind === "sounds" && s.audioClips?.some((c) => c.asset === id))
    users.add("Audio timeline");
  return [...users];
}

export function removeResource(s: Scene, resource: Resource) {
  const { kind, id } = resource;
  const users = assetUsers(s, resource);
  if (users.length) throw Error("In use by " + users.join(", "));
  const list = s[kind];
  const index = list?.findIndex((a) => a.id === id) ?? -1;
  if (!list || index < 0) return;
  list.splice(index, 1);
  if (kind === "prefabs")
    for (const item of s.items) if (item.prefab?.id === id) delete item.prefab;
}
