import type { player, BodyState } from "@orbit/runtime";
import { nativeProps, type Parallax, cameraOf } from "@orbit/core";
import type { prepare } from "./bindings";
import type { Scene } from "@orbit/core";
import { AudioPlayer } from "@orbit/runtime";
import type {
  ScriptPose,
  ScriptAnimation,
} from "../services/renderer/EditorRenderer";
import type { AudioData } from "@orbit/runtime";
import { sandbox } from "./sandbox";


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
  const controls = new Map<
    string,
    { moveX?: number; jump?: number; teleport?: [number, number] }
  >();
  const scripted = new Set(build.bindings.map((b) => b.id));
  const texts = new Map<string, string>();
  const poses = new Map<string, ScriptPose>(),
    actions = new Map<string, ScriptAnimation>();
  const audio = new AudioPlayer();
  const worker = sandbox(
    build.code,
    build.bindings,
    {
      ...build.resources,
      // Standalone builds resolve external audio maps when the scene loads.
      cues: (scene.sounds ?? []).flatMap((sound) =>
        sound.regions.map((region) => sound.id + "/" + region.name),
      ),
    },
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
        if (op === "text") {
          const [value] = args;
          if (
            typeof item.text !== "string" ||
            args.length !== 1 ||
            typeof value !== "string" ||
            value.length > 4096
          ) throw Error("Invalid text on " + item.name);
          texts.set(id, value);
          continue;
        }
        if (op === "teleport") {
          if (
            !scripted.has(id) ||
            !nativeProps(item, "orbit.rigidbody2d")?.dynamic ||
            args.length !== 2 ||
            !args.every(
              (v) =>
                typeof v === "number" &&
                Number.isFinite(v) &&
                Math.abs(v) <= 1e6,
            )
          )
            throw Error("Invalid teleport on " + item.name);
          controls.set(id, { teleport: [Number(args[0]), Number(args[1])] });
          continue;
        }
        if (op === "moveX" || op === "jump") {
          const speed = args[0];
          if (
            !scripted.has(id) ||
            !nativeProps(item, "orbit.rigidbody2d")?.dynamic ||
            args.length !== 1 ||
            typeof speed !== "number" ||
            !Number.isFinite(speed) ||
            Math.abs(speed) > 10000 ||
            (op === "jump" && speed <= 0)
          )
            throw Error("Invalid " + op + " on " + item.name);
          controls.set(id, { ...controls.get(id), [op]: speed });
          continue;
        }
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
        if (op === "display") {
          const [x, y, alpha, flip] = args;
          if (
            args.length !== 4 ||
            ![x, y, alpha].every(Number.isFinite) ||
            typeof alpha !== "number" ||
            alpha < 0 ||
            alpha > 1 ||
            typeof flip !== "boolean"
          )
            throw Error("Invalid display on " + item.name);
          poses.set(id, {
            x: Number(x),
            y: Number(y),
            alpha,
            rotation: 0,
            flip,
          });
        }
        if (op === "pose") {
          if (args.length !== 4 || !args.every(Number.isFinite))
            throw Error("Invalid transform on " + item.name);
          const [x, y, rotation, alpha] = args as number[];
          const prev = poses.get(id) ?? { x: 0, y: 0, rotation: 0, alpha: 1 };
          poses.set(id, {
            ...prev,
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
    texts,
    actions,

    syncPhysics(view: ReturnType<typeof player>) {
      const bodies = new Map<string, BodyState>();
      for (const id of scripted) {
        const current = view.getBody(id);
        if (!current) continue;
        const command = controls.get(id);
        if (command?.teleport) view.teleport(id, ...command.teleport);
        if (command?.moveX !== undefined) view.moveX(id, command.moveX);
        if (command?.jump !== undefined) view.jump(id, command.jump);
        controls.delete(id);
        bodies.set(id, command ? view.getBody(id)! : current);
      }
      worker.setBodies(bodies);
      for (const { a, b, started } of view.getContacts()) {
        for (const [self, other] of [
          [a, b],
          [b, a],
        ]) {
          if (scripted.has(self.id))
            worker.event(
              started ? "onCollisionEnter" : "onCollisionExit",
              self.id,
              JSON.stringify({
                otherId: other.id,
                kind: other.kind,
                sensor: self.sensor || other.sensor,
              }),
            );
        }
      }
    },
    pause() {
      audio.stop();
      controls.clear();
      worker.event("clearKeys");
    },
    dispose() {
      audio.stop();
      worker.dispose();
    },
  };
}
