import type { EditorSession } from "./EditorContext.svelte";
import { folderPicker } from "../services/project/folder";
export type Command = {
  label: string;
  run: () => unknown;
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  divider?: boolean;
};
export function commands(
  e: EditorSession,
  settings: () => void,
  build: () => void,
): Record<string, Command[]> {
  const p = e.preferences.prefs;
  const empty = !e.selection.length;
  const file: Command[] = [
    { label: "New Project", run: () => e.resetProject() },
    { label: "Open Project Folder…", shortcut: "Ctrl O", run: e.chooseFolder },
    { label: "Open Project ZIP…", run: () => e.project.click() },
    { label: "Save", shortcut: "Ctrl S", run: e.saveCurrent, divider: true },
  ];
  if (folderPicker)
    file.push({
      label: "Save Project to Folder…",
      run: () => e.saveFolder(true),
    });
  file.push(
    { label: "Download ZIP", run: e.saveProject },
    { label: "Close Project", divider: true, run: () => e.resetProject(true) },
  );
  return {
    File: file,
    Edit: [
      {
        label: "Undo",
        shortcut: "Ctrl Z",
        run: () => e.undo(),
        disabled: !e.past.length,
      },
      {
        label: "Redo",
        shortcut: "Ctrl Y",
        run: () => e.undo(true),
        disabled: !e.future.length,
      },
      {
        label: "Copy",
        shortcut: "Ctrl C",
        run: e.copySelection,
        disabled: empty,
        divider: true,
      },
      { label: "Paste", shortcut: "Ctrl V", run: e.pasteSelection },
      {
        label: "Duplicate",
        shortcut: "Ctrl D",
        run: e.duplicate,
        disabled: empty,
      },
      { label: "Delete", shortcut: "Del", run: e.remove, disabled: empty },
      {
        label: "Select All",
        shortcut: "Ctrl A",
        run: () => e.selectAll(),
        divider: true,
      },
      { label: "Invert Selection", run: () => e.selectAll(true) },
      { label: "Deselect", shortcut: "Esc", run: () => e.select() },
      {
        label: "Group",
        shortcut: "Ctrl G",
        run: () => e.createGroup(),
        disabled: empty,
        divider: true,
      },
      {
        label: "Ungroup",
        shortcut: "Ctrl Shift G",
        run: e.dissolve,
        disabled: !e.obj?.group,
      },
    ],
    Project: [
      { label: "Package Manager", run: () => (e.packagesOpen = true) },
      { label: "Build Web Game…", run: build, divider: true },
      { label: "Play in New Tab", run: () => e.openPreview() },
      {
        label: "Export Runtime JSON",
        run: () => e.services.project.download(e.s, false),
        divider: true,
      },
      { label: "Export Developer ZIP", run: e.exportDeveloperProject },
    ],
    Scene: [
      { label: "New Scene", run: e.addScene },
      { label: "Duplicate Scene", run: e.duplicateScene },
      { label: "Scene Settings", run: () => e.select() },
      {
        label: "Delete Scene",
        run: e.deleteScene,
        disabled: e.workspaces.length === 1,
        divider: true,
      },
    ],
    View: [
      {
        label: "Frame Selected",
        shortcut: "F",
        run: e.focusSelected,
        disabled: empty,
      },
      { label: "Frame All", shortcut: "Shift F", run: e.frameAll },
      { label: "Fit Game Frame", run: e.fit },
      {
        label: "Show Grid",
        checked: p.grid,
        run: () => (p.grid = !p.grid),
        divider: true,
      },
      { label: "Snap to Grid", checked: p.snap, run: () => (p.snap = !p.snap) },
      {
        label: "Show Rulers",
        checked: p.rulers,
        run: () => (p.rulers = !p.rulers),
      },
      {
        label: "Show Guides",
        checked: p.guides,
        run: () => (p.guides = !p.guides),
      },
      {
        label: "Snap to Guides",
        checked: p.snapGuides,
        run: () => (p.snapGuides = !p.snapGuides),
      },
      {
        label: "Clear Guides",
        disabled: !e.slots[e.activeScene].guides.lines.length,
        run: () => (e.slots[e.activeScene].guides.lines = []),
      },
      {
        label: "Show Frame Border",
        checked: p.bounds,
        run: () => (p.bounds = !p.bounds),
      },
      {
        label: "Smart Guides",
        checked: p.smart,
        run: () => (p.smart = !p.smart),
      },
      {
        label: "Show Gizmos",
        checked: p.gizmos,
        run: () => (p.gizmos = !p.gizmos),
      },
      {
        label: "Camera Icons",
        checked: p.cameras,
        run: () => (p.cameras = !p.cameras),
        disabled: !p.gizmos,
      },
      {
        label: "Emitter Icons",
        checked: p.emitters,
        run: () => (p.emitters = !p.emitters),
        disabled: !p.gizmos,
      },
      {
        label: "Sound Icons",
        checked: p.sounds,
        run: () => (p.sounds = !p.sounds),
        disabled: !p.gizmos,
      },
    ],
    Settings: [
      {
        label: "Keyboard Shortcuts…",
        run: () => window.dispatchEvent(new Event("orbit-shortcuts")),
      },
      { label: "Grid & Snapping…", run: settings },
      {
        label: "Select Parent Groups",
        checked: p.selectGroups,
        run: () => (p.selectGroups = !p.selectGroups),
        divider: true,
      },
      {
        label: "Ignore Tile Layers",
        checked: p.skipTiles,
        run: () => (p.skipTiles = !p.skipTiles),
      },
      {
        label: "Marquee Fully Inside",
        checked: p.contained,
        run: () => (p.contained = !p.contained),
      },
    ],
    Window: [
      {
        label: "Command Palette…",
        shortcut: "Ctrl K",
        run: () => window.dispatchEvent(new Event("orbit-palette")),
      },
      {
        label: "Saved Layouts…",
        run: () => window.dispatchEvent(new Event("orbit-layouts")),
      },
      { label: "Project Browser", run: () => (e.tab = "Assets") },
      { label: "Timeline", run: () => (e.tab = "Timeline") },
      { label: "Console", run: () => (e.tab = "Console") },
      {
        label: "Particle Editor",
        run: () => (e.panel = "Particles"),
        divider: true,
      },
      {
        label: "Tilemap Editor",
        run: () => (e.panel = "Tiles"),
        disabled: !e.obj?.tilemap,
      },
      {
        label: "Reset Layout",
        run: () => window.dispatchEvent(new Event("orbit-reset-layout")),
        divider: true,
      },
    ],
  };
}
