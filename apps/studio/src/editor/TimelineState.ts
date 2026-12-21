import type { Asset, Item, Cue } from "@orbit/core";

export const cueLabels = {
  name: "Animation",
  frame: "Frame",
  skin: "Skin",
  speed: "Speed",
};
export type Channel = keyof typeof cueLabels;
export const channelsFX = Object.keys(cueLabels) as Channel[];

export type MovingCue = { key: Channel; c: Cue; t: number };

export function playbackRows(
  obj: Item | undefined,
  sourceAsset: Asset | undefined,
  movingCue?: MovingCue,
) {
  return channelsFX
    .filter((k) =>
      sourceAsset?.spine
        ? k !== "frame" && (k !== "skin" || sourceAsset.spine.skins.length)
        : k !== "skin",
    )
    .map((k) => ({
      k,
      label: cueLabels[k],
      points: (obj?.playback?.cues ?? [])
        .filter((c) => c[k] !== undefined)
        .map((c) => ({
          c,
          pos: movingCue?.key === k && movingCue.c === c ? movingCue.t : c.time,
        })),
    }));
}

export function playbackBlocks(obj: Item | undefined, span: number) {
  const p = obj?.playback;
  if (!p) return [];
  const starts = [
    {
      time: 0,
      name: p.name,
      mode: undefined,
      clipSpeed: undefined,
      speed: undefined,
    },
    ...p.cues.filter((c) => c.name !== undefined),
  ];
  return starts
    .map((c, i) => ({ ...c, width: (starts[i + 1]?.time ?? span) - c.time }))
    .filter((c) => c.width > 0);
}
