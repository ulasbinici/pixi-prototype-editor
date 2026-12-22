import { nativeProps } from "../components/native";
import { particleEnd } from "../components/particles";
import type { Asset, Playback, Rig, Scene } from "../scene/model";
import { playbackMode } from "./playback";
import { clipLength } from "../assets/audio";
export function samplePose(
  duration: number,
  elapsed: number,
  mode: ReturnType<typeof playbackMode>,
) {
  if (!mode.pingPong || !duration)
    return {
      loop: mode.loop,
      seconds: mode.loop ? elapsed : Math.min(duration, elapsed),
    };
  const cycle = 2 * duration;
  const phase = mode.loop ? elapsed % cycle : Math.min(elapsed, cycle);
  return { loop: false, seconds: Math.min(phase, cycle - phase) };
}
export function rigTime(rig: Rig, p: Playback, time: number) {
  let name = p.name,
    skin = p.skin,
    speed = p.speed,
    cursor = p.start,
    seconds = 0,
    active = p.autoPlay;
  let mode = playbackMode(p),
    trackSpeed = p.speed;
  let previous:
      | {
          name: string;
          seconds: number;
          speed: number;
          mode: ReturnType<typeof playbackMode>;
        }
      | undefined,
    transition = 0;
  for (const c of p.cues) {
    if (c.time > time) break;
    if (active) seconds += Math.max(0, c.time - cursor) * speed;
    cursor = Math.max(c.time, cursor);
    if (c.name !== undefined) {
      previous = { name, seconds, speed: active ? speed : 0, mode };
      mode = playbackMode(p, c.mode);
      speed = c.clipSpeed ?? trackSpeed;
      name = c.name;
      seconds = 0;
      cursor = transition = c.time;
      active = true;
    }
    if (c.skin !== undefined) skin = c.skin;
    if (c.speed !== undefined) speed = trackSpeed = c.speed;
  }
  const duration = rig.clips[name] * (mode.pingPong ? 2 : 1);
  const end =
    cursor +
    (active
      ? (mode.loop && duration
          ? duration - (seconds % duration)
          : Math.max(0, duration - seconds)) / speed
      : 0);
  if (active && Number.isFinite(time))
    seconds += Math.max(0, time - cursor) * speed;
  return {
    name,
    skin,
    speed,
    ...samplePose(rig.clips[name], seconds, mode),
    previous,
    mixTime: time - transition,
    end,
    held: !active,
    frame: 0,
    frames: [] as string[],
    key: "",
  };
}
export function sequenceAt(a: Asset, p: Playback, t: number) {
  if (a.spine) return rigTime(a.spine, p, t);
  let name = p.name,
    speed = p.speed,
    cursor = p.start,
    elapsed = 0;
  let mode = playbackMode(p),
    trackSpeed = p.speed;
  let hold: number | undefined = p.autoPlay ? undefined : p.initial;
  // Integrate elapsed frames between keys. Speed alone never resets the phase.
  for (const c of p.cues) {
    if (c.time > t) break;
    if (hold === undefined)
      elapsed += Math.max(0, c.time - cursor) * p.fps * speed;
    cursor = Math.max(cursor, c.time);
    if (c.name !== undefined) {
      name = c.name;
      mode = playbackMode(p, c.mode);
      speed = c.clipSpeed ?? trackSpeed;
      elapsed = 0;
      hold = undefined;
      cursor = c.time;
    }
    if (c.speed !== undefined) speed = trackSpeed = c.speed;
    if (c.frame !== undefined) {
      hold = c.frame ?? undefined;
      if (hold !== undefined) {
        const last = a.animations![name].length - 1;
        hold = Math.min(hold, last);
        elapsed = p.reverse ? last - hold : hold;
      }
    }
  }
  const frames = a.animations![name],
    n = frames.length,
    period = mode.pingPong && n > 1 ? 2 * n - 2 : n;
  const step = Math.floor(
    elapsed +
      (Number.isFinite(t) ? Math.max(0, t - cursor) * p.fps * speed : 0) +
      1e-7,
  );
  const phase = mode.loop
    ? step % period
    : Math.min(step, mode.pingPong ? period : n - 1);
  const index = phase < n ? phase : period - phase;
  const frame =
    hold === undefined
      ? p.reverse
        ? n - 1 - index
        : index
      : Math.min(n - 1, hold);
  return {
    name,
    skin: undefined,
    frames,
    frame,
    key: frames[frame],
    speed,
    held: hold !== undefined,
    end:
      cursor +
      (hold === undefined
        ? (mode.loop
            ? period - (elapsed % period)
            : Math.max(0, period - elapsed)) /
          (speed * p.fps)
        : 0),
  };
}
export function duration(s: Scene) {
  let end = Math.max(
    0,
    ...s.items.map((i) => {
      const p = nativeProps(i, "orbit.particles");
      return p ? particleEnd(p) : 0;
    }),
    ...s.items.map(({ motion: m }) =>
      m
        ? m.start +
          m.duration * (m.repeat === -1 ? (m.yoyo ? 2 : 1) : 1 + m.repeat)
        : 0,
    ),
    ...(s.audioClips ?? []).map((c) => c.start + clipLength(s, c)),
    ...s.clips.map((c) => c.start + c.duration),
  );
  for (const i of s.items)
    if (i.playback) {
      const p = i.playback;
      end = Math.max(
        end,
        sequenceAt(
          s.assets.find((a) => a.id === i.asset)!,
          p,
          Infinity,
        ).end,
      );
    }
  return end;
}
