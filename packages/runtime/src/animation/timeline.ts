import { nativeProps, usesModule } from "@orbit/core";
import { duration, type Scene, type Item } from "@orbit/core";
import { gsap } from "gsap";

export function createTimeline(s: Scene, states: Map<string, Item>) {
  const timeline = gsap.timeline({ paused: true });
  for (const c of [...s.clips].sort((a, b) => a.start - b.start)) {
    timeline.to(
      states.get(c.target)!,
      { [c.field]: c.to, duration: c.duration, ease: c.ease },
      c.start,
    );
  }
  const end = duration(s);
  if (end > timeline.duration())
    timeline.to({ t: 0 }, { t: 1, duration: end }, 0);
  // Keep the clock alive without replaying finite property tracks.
  if (
    usesModule(s, "physics").length ||
    s.items.some(
      (i) => i.motion?.repeat === -1 || nativeProps(i, "orbit.particles")?.loop,
    )
  )
    timeline.to({ tick: 0 }, { tick: 1, duration: 1, repeat: -1 }, 0);
  return timeline;
}
