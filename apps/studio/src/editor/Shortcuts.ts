type Actions = {
  saveCurrent: () => void;
  chooseFolder: () => void;
  stop: () => void;
  dissolve: () => void;
  createGroup: () => void;
  copySelection: () => void;
  pasteSelection: () => void;
  undo: (redo: boolean) => void;
  duplicate: () => void;
  setTool: (tool: string) => void;
  selectAll: () => void;
  frameAll: () => void;
  focusSelected: () => void;
  toggle: () => void;
  removeAsset: () => void;
  remove: () => void;
  select: () => void;
  closeShapeMenu: () => void;
};
type State = {
  drawingPath: boolean;
  fileMenu: HTMLDetailsElement;
  opening: boolean;
  ready: boolean;
  saving: boolean;
  question: boolean;
  modal: boolean;
  playing: boolean;
  run?: { event: (name: "onKeyDown", id: string, key: string) => void };
};
export function createShortcuts(state: () => State, actions: Actions) {
  const {
    saveCurrent,
    chooseFolder,
    stop,
    dissolve,
    createGroup,
    copySelection,
    pasteSelection,
    undo,
    duplicate,
    setTool,
    focusSelected,
    toggle,
    remove,
    select,
    closeShapeMenu,
  } = actions;
  return function key(e: KeyboardEvent) {
    const { fileMenu, opening, ready, saving, question, modal, playing, run } =
      state();
    if (e.key === "Escape" && fileMenu?.open) {
      fileMenu.open = false;
      return;
    }
    if (e.target instanceof Element && e.target.closest(".monaco-editor")) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveCurrent();
      }
      return;
    }
    if (opening || !ready) return;
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "o" &&
      !question &&
      !saving
    ) {
      e.preventDefault();
      void chooseFolder();
      return;
    }
    if (modal || e.target instanceof HTMLTextAreaElement) return;
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement
    )
      return;
    if (run && playing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === "Escape") stop();
      else if (!e.repeat) run.event("onKeyDown", "", e.key);
      if (e.key === " " || e.key.startsWith("Arrow")) e.preventDefault();
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === "a") actions.selectAll();
      else if (k === "g") e.shiftKey ? dissolve() : createGroup();
      else if (k === "c") copySelection();
      else if (k === "v") pasteSelection();
      else if (k === "z") undo(e.shiftKey);
      else if (k === "y") undo(true);
      else if (k === "d") duplicate();
      else if (k === "s") saveCurrent();
      else return;
      e.preventDefault();
    } else if (["v", "w", "e", "r", "p"].includes(e.key.toLowerCase()))
      setTool(e.key.toLowerCase());
    else if (e.key.toLowerCase() === "f")
      e.shiftKey ? actions.frameAll() : focusSelected();
    else if (e.code === "Space") {
      toggle();
      e.preventDefault();
    } else if (e.key === "Delete") {
      if (e.target instanceof Element && e.target.closest(".assets")) {
        e.preventDefault();
        if (!e.repeat && e.target.closest('button[aria-pressed="true"]'))
          actions.removeAsset();
      } else remove();
    } else if (e.key === "Escape") {
      if (state().drawingPath) {
        setTool("v");
        return;
      }
      closeShapeMenu();
      setTool("v");
      select();
    }
  };
}
