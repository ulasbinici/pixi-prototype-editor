import type { Scene } from "@orbit/core";

type History = { past: Scene[]; future: Scene[] };
const limit = 50;

export function recordChange(past: Scene[], scene: Scene): History {
  return { past: [...past.slice(1 - limit), scene], future: [] };
}

export function stepHistory(
  { past, future }: History,
  current: Scene,
  redo: boolean,
) {
  const scene = (redo ? future : past).at(-1);
  if (!scene) return;
  return redo
    ? { scene, past: [...past, current], future: future.slice(0, -1) }
    : { scene, past: past.slice(0, -1), future: [...future, current] };
}
