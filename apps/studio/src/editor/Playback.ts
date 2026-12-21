/** Advance in seconds. Continuous playback leaves looping to individual clips. */
export function advance(
  time: number,
  delta: number,
  end: number,
  continuous: boolean,
) {
  const next = time + delta;
  const finished = !continuous && next >= end;
  return { time: finished ? end : next, playing: !finished };
}
