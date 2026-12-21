import type { Region } from "@orbit/core";
import { extendSelection, toggleSelection } from "./Selection";

export function selectFrames(
  event: MouseEvent,
  name: string,
  visible: Region[],
  selected: string[],
  anchor: string,
  adding: boolean,
) {
  if (event.shiftKey && anchor) {
    const a = visible.findIndex((frame) => frame.name === anchor);
    const b = visible.findIndex((frame) => frame.name === name);
    const frames =
      a < 0 || b < 0
        ? [name]
        : visible
            .slice(Math.min(a, b), Math.max(a, b) + 1)
            .map((frame) => frame.name);
    return { frames, anchor };
  }
  return {
    frames:
      extendSelection(event) || adding
        ? toggleSelection(selected, name)
        : [name],
    anchor: name,
  };
}
