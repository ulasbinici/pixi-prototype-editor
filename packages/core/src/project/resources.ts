import type { Scene } from "../scene/model";
import { parseRegions } from "../assets/audio";
import { parseFrames } from "../assets/atlas";
import { check } from "../scene/validate";
export async function resolveSheets(
  scene: Scene,
  read: (path: string) => Promise<string>,
) {
  await Promise.all(
    scene.assets.map(async (a) => {
      if (!/^assets\/(?:[\w-]+\/)*[\w.-]+\.json$/i.test(a.path)) return;
      const sheet = JSON.parse(await read(a.path));
      const file = sheet.meta?.image;
      if (
        typeof file !== "string" ||
        !/^([\w.-]+)\.(png|webp)$/i.test(file) ||
        !sheet.frames
      )
        throw Error("Invalid atlas: " + a.path);
      a.frames = parseFrames(sheet);
      a.animations = sheet.animations;
      a.path = a.path.slice(0, a.path.lastIndexOf("/") + 1) + file;
    }),
  );
  for (const a of scene.sounds ?? []) {
    if (a.map && !/^audio\/(?:[\w-]+\/)*[\w-]+\.json$/.test(a.map))
      throw Error("Invalid audio map path");
    a.regions = parseRegions(
      a.map ? new TextEncoder().encode(await read(a.map)) : undefined,
      a.duration,
    );
  }
  check(scene);
}
