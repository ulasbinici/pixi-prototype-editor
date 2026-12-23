import type { Scene } from "../scene/model";
export const browserRoots = [
  "assets",
  "audio",
  "fonts",
  "spine",
  "scripts",
  "scenes",
  "prefabs",
];
export function directory(path: string) {
  return path.slice(0, Math.max(0, path.lastIndexOf("/")));
}
export function filename(path: string) {
  return path.slice(path.lastIndexOf("/") + 1);
}
export function validDirectory(path: string) {
  const [root, ...parts] = path.split("/");
  return (
    browserRoots.includes(root) &&
    parts.every(
      (p) =>
        (root === "scripts" ? /^[A-Za-z_]\w*$/ : /^[\w-]+$/).test(p) &&
        !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(p),
    )
  );
}
export type BrowserEntry = {
  kind: string;
  id: string;
  name: string;
  path: string;
};
export function projectEntries(
  scene: Scene,
  scripts: string[],
  scenes: { path: string; doc: Scene }[],
): BrowserEntry[] {
  return [
    ...scene.assets.map(({ id, name, path, spine, frames }) => ({
      kind: spine ? "Spine" : frames ? "Sheets" : "Images",
      id,
      name,
      path: spine ? directory(path) : path,
    })),
    ...(scene.fonts ?? []).map(({ id, name, path }) => ({
      kind: "Fonts",
      id,
      name,
      path,
    })),
    ...(scene.sounds ?? []).map(({ id, name, path }) => ({
      kind: "Audio",
      id,
      name,
      path,
    })),
    ...(scene.prefabs ?? []).map((p) => ({
      kind: "Prefabs",
      id: p.id,
      name: p.items.find((i) => !i.parent)!.name,
      path: (p.folder ?? "prefabs") + "/" + p.id + ".prefab",
    })),
    ...scripts.map((id) => ({
      kind: "Scripts",
      id,
      name: filename(id),
      path: "scripts/" + id,
    })),
    ...scenes.map(({ path, doc }) => ({
      kind: "Scenes",
      id: path,
      name: doc.name,
      path,
    })),
  ];
}
export function projectFolders(entries: BrowserEntry[], empty: string[] = []) {
  const paths = new Set(browserRoots);
  for (let dir of [...empty, ...entries.map((f) => directory(f.path))]) {
    while (dir) {
      paths.add(dir);
      dir = directory(dir);
    }
  }
  return [...paths].sort((a, b) => a.localeCompare(b));
}
