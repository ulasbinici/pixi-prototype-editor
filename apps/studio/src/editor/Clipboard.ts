import type { Scene } from "@orbit/core";
import { paste } from "./scene";

type Selection = { scene: Scene; ids: string[] };

export function createClipboard(
  selected: () => Selection | undefined,
  update: (change: (scene: Scene) => void) => void,
  choose: (ids: string[]) => void,
) {
  let clipboard: Selection | undefined;
  function copySelection() {
    const next = selected();
    if (next) clipboard = next;
  }
  function pasteSelection(source = clipboard) {
    if (!source) return;
    let ids: string[] = [];
    update((d) => {
      ids = paste(d, source.scene, source.ids);
    });
    choose(ids);
  }

  function duplicate() {
    const next = selected();
    if (next) pasteSelection(next);
  }
  return {
    copySelection,
    pasteSelection,
    duplicate,
    clearClipboard: () => {
      clipboard = undefined;
    },
  };
}
