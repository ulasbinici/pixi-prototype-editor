import type { Scene, Asset, FontAsset, SoundAsset } from "../scene/model";
export function assetManifest(scene: Scene) {
  const taken = new Set<string>();
  const entries: (Asset | FontAsset | SoundAsset)[] = [
    ...scene.assets,
    ...(scene.fonts ?? []),
    ...(scene.sounds ?? []),
  ];
  for (const a of entries)
    if (a.alias !== undefined) {
      if (
        typeof a.alias !== "string" ||
        !a.alias.trim() ||
        a.alias.trim() !== a.alias ||
        taken.has(a.alias)
      )
        throw Error("Aliases must be unique and non-empty");
      taken.add(a.alias);
    }
  return entries.map((a) => {
    const base = a.name.replace(/\.[^.]+$/, "") || a.id;
    let alias = a.alias ?? base;
    if (!a.alias) {
      for (let i = 2; taken.has(alias); i++) alias = base + "-" + i;
      taken.add(alias);
    }
    const type =
      "duration" in a
        ? a.map
          ? "Audio sprite"
          : "Audio"
        : scene.fonts?.includes(a as FontAsset)
          ? (a as FontAsset).page
            ? "Bitmap font"
            : "Font"
          : (a as Asset).spine
            ? "Spine"
            : (a as Asset).frames
              ? "Atlas"
              : "Image";
    const paths = [
      a.path,
      (a as Asset).spine?.atlas,
      (a as FontAsset).page,
      (a as SoundAsset).map,
      (a as Asset).frames
        ? a.path.replace(/\.(png|webp)$/i, ".json")
        : undefined,
    ].filter((p): p is string => !!p);
    return { id: a.id, alias, type, paths, name: a.name };
  });
}
