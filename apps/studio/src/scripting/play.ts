import { nativeProps, type Parallax, cameraOf } from "@orbit/core";
import { ComponentRegistry, resolveValue } from "@orbit/sdk";
import type { Scene } from "@orbit/core";
import { AudioPlayer } from "@orbit/runtime";
import type {
  ScriptPose,
  ScriptAnimation,
} from "../services/renderer/EditorRenderer";
import type { AudioData } from "@orbit/runtime";
import { sandbox } from "./sandbox";
import type { Sources } from "./model";

export async function prepare(scene: Scene, sources: Sources) {
  const { inspect } = await import("./ide");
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
      items: scene.items.map(({ id, name, nativeComponents }) => ({
        id,
        name,
        nativeComponents,
      })),
      assets: scene.assets.map(({ id, name, path }) => ({ id, name, path })),
    },
  };
}
export function runScripts(
  audioBank: Map<string, AudioData>,
  scene: Scene,
  build: Awaited<ReturnType<typeof prepare>>,
  now: () => number,
  log: (line: string) => void,
  fail: (reason: string) => void,
) {
  const camera: {
    id?: string;
    zooms: Map<string, number>;
    parallax: Map<string, Parallax>;
  } = {
    zooms: new Map(),
    parallax: new Map(),
  };
  const poses = new Map<string, ScriptPose>(),
    actions = new Map<string, ScriptAnimation>();
  const audio = new AudioPlayer();
  const worker = sandbox(
    build.code,
    build.bindings,
    build.resources,
    (commands) => {
      poses.clear();
      for (const [op, id, ...args] of commands) {
        if (typeof id !== "string") continue;
        if (op === "log") {
          log(id.slice(0, 400));
          continue;
        }
        if (op === "sound") {
          const asset = scene.sounds?.find((a) => id.startsWith(a.id + "/"));
          const region = asset?.regions.find(
            (r) => r.name === id.slice(asset.id.length + 1),
          );
          if (!asset || !region) throw Error("Missing sound");
          audio
            .play(
              {
                ...scene,
                audioClips: [
                  {
                    id: "script",
                    asset: asset.id,
                    region: region.name,
                    start: 0,
                    volume: 1,
                    speed: 1,
                    muted: false,
                    loop: false,
                  },
                ],
              },
              audioBank,
              0,
            )
            .catch((e) => log(String(e)));
          continue;
        }
        const item = scene.items.find((i) => i.id === id);
        if (!item) throw Error("Missing scene target");
        if (op === "parallax") {
          if (
            !nativeProps(item, "orbit.parallax") ||
            args.length !== 4 ||
            !args.every(Number.isFinite)
          )
            throw Error("Invalid Parallax command");
          const [factorX, factorY, offsetX, offsetY] = args as number[];
          if (factorX < 0 || factorX > 4 || factorY < 0 || factorY > 4)
            throw Error("Invalid parallax factor");
          camera.parallax.set(id, { factorX, factorY, offsetX, offsetY });
          continue;
        }
        if (op === "camera" || op === "cameraZoom") {
          if (!cameraOf(item)) throw Error("No camera on " + item.name);
          if (op === "camera") camera.id = id;
          else {
            const zoom = args[0];
            if (
              typeof zoom !== "number" ||
              !Number.isFinite(zoom) ||
              zoom < 0.1 ||
              zoom > 10
            )
              throw Error("Invalid camera zoom");
            camera.zooms.set(id, zoom);
          }
          continue;
        }
        if (op === "pose") {
          if (args.length !== 4 || !args.every(Number.isFinite))
            throw Error("Invalid transform on " + item.name);
          const [x, y, rotation, alpha] = args as number[];
          const prev = poses.get(id) ?? { x: 0, y: 0, rotation: 0, alpha: 1 };
          poses.set(id, {
            x: prev.x + x,
            y: prev.y + y,
            rotation: prev.rotation + rotation,
            alpha: prev.alpha * alpha,
          });
        }
        if (op === "spine") {
          const [name, speed, loop] = args;
          const rig = scene.assets.find((a) => a.id === item.asset)?.spine;
          if (
            !rig ||
            typeof name !== "string" ||
            !Object.hasOwn(rig.clips, name) ||
            typeof speed !== "number" ||
            !Number.isFinite(speed) ||
            speed <= 0
          )
            throw Error("Invalid Spine animation or speed on " + item.name);
          actions.set(id, {
            name,
            speed,
            start: now(),
            duration: rig.clips[name],
            loop: !!loop,
          });
        }
      }
    },
    fail,
  );
  return {
    ...worker,
    camera,
    poses,
    actions,
    pause: () => audio.stop(),
    dispose() {
      audio.stop();
      worker.dispose();
    },
  };
}
