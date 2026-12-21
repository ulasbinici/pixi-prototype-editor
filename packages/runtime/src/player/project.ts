import { parseProjectManifest, scenePath } from "@orbit/core";
import { loadScene } from "./loadScene";

/** Load one visual scene without downloading the project's scripts or other scenes. */
export async function loadProjectScene(url: string, index?: number) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Cannot load project");
  const { count, root, active, sceneFiles } = parseProjectManifest(
    await response.json(),
  );
  const selected = index ?? active;
  if (!Number.isSafeInteger(selected) || selected < 0 || selected >= count)
    throw Error("Invalid scene index");
  if (sceneFiles)
    return loadScene(
      new URL(sceneFiles[selected], response.url).href,
      response.url,
    );
  return loadScene(new URL(scenePath(selected, root), response.url).href);
}
