import { pickTarget } from "./Marquee.svelte";
import { Guides, smartAlignment, type Guide } from "./Guides.svelte";
import { createPreferences } from "./WorkspacePreferences.svelte";
import { sceneFrame, encompass } from "./ViewportState";
import { createMarquee, selectable } from "./Marquee.svelte";
import {
  buildScene,
  defaults,
  webFiles,
  type Settings,
} from "@orbit/project-builder";
import { makeNative } from "@orbit/core";
import { cameraOf, setCamera } from "@orbit/core";
import type { CollisionKind } from "@orbit/core";
import type { TileTool } from "../tools/tileStroke";
import { createTilemap, tileRegions as getRegions } from "@orbit/core";
import { upgradeCamera, addCamera } from "@orbit/core";
import {
  activeModules,
  moduleIds,
  usesModule,
  type ModuleId,
} from "@orbit/core";
import { runtimePlugins } from "@orbit/runtime";
import { defaultRope, newMotion } from "@orbit/core";
import { assetManifest } from "@orbit/core";
import { selectedResource, assetUsers, removeResource } from "./AssetRemoval";
import { createPrefab, placePrefab, editPrefab } from "@orbit/core";
import { ComponentRegistry, type Plugin } from "@orbit/sdk";
import { createClipboard } from "./Clipboard";
import { createShortcuts } from "./Shortcuts";
import { fitScale, focusBounds } from "./ViewportState";
import { advance } from "./Playback";
import {
  cueLabels,
  channelsFX,
  playbackRows,
  playbackBlocks,
  type Channel,
  type MovingCue,
} from "./TimelineState";
import { selectFrames } from "./AssetSelection";
import { extendSelection, toggleSelection } from "./Selection";
import { createTransformTools, signedScale } from "../tools/TransformTools";
import {
  poseAt,
  setPoseKey,
  names,
  readTrack,
  writeTrack,
  sample,
  round,
  type Frame,
} from "$editor/keyframes";

import { onMount } from "svelte";
import { recordChange, stepHistory } from "./History";
import { blank, sprite, uid, manifestName } from "@orbit/core";
import {
  matrix,
  world,
  local,
  compose,
  ancestors,
  roots,
  subtree,
  group,
  ungroup,
  reparent,
} from "$editor/scene";
import { readBitmap } from "@orbit/runtime";
import {
  check,
  tree,
  channels,
  type Shape,
  type Scene,
  type Item,
  type Field,
  type FontAsset,
} from "@orbit/core";

import { AudioPlayer } from "@orbit/runtime";
import { audioFormat, type SoundClip, type SoundAsset } from "@orbit/core";

import { type Sources, type Binding } from "../scripting/model";
import { runScripts } from "../scripting/play";
import { prepare } from "../scripting/bindings";
import { loadFolderFiles } from "@orbit/core";

import {
  folderPicker,
  openFolder,
  writeFolder,
  type Folder as ProjectFolder,
} from "../services/project/folder";
import {
  playback,
  sequenceAt,
  duration,
  type Playback,
  type Cue,
} from "@orbit/core";
import { createServices } from "../services/createServices";
import { readFile } from "../services/project/files";
export function createSession() {
  const services = createServices();
  const { app, assets, renderer, project: projectIO, atlas } = services;
  const { refresh, render, hit, bounds } = renderer;
  const {
    registerFont,
    glyphs,
    register,
    prune,
    audioBank,
    importAudio,
    importRigs,
    rigItem,
  } = assets;
  const { download, openProject, projectFiles, readProjectFiles } = projectIO;
  const { pack, importSheet } = atlas;
  const mixer = new AudioPlayer();
  let soundId = $state("");
  function selectSound(c: SoundClip) {
    const at = time;
    select();
    seek(at);
    soundId = c.id;
  }
  function soundLabel(c: SoundClip) {
    const file = s.sounds?.find((a) => a.id === c.asset)?.name;
    return c.region === "Full sound" ? file : c.region;
  }
  function inspectSound(c: SoundClip) {
    const at = time;
    update((d) => {
      d.audioClips = d.audioClips?.map((k) => (k.id === c.id ? c : k));
    });
    seek(at);
  }
  let audioDraft = $state.raw<SoundClip>();
  let audioDrag = $state.raw<SoundClip>();
  let suppressSoundClick = false;
  function newSound(
    asset: SoundAsset,
    region: SoundAsset["regions"][number],
  ): SoundClip {
    return {
      id: uid(),
      asset: asset.id,
      region: region.name,
      start: round(time),
      speed: 1,
      loop: region.loop,
      volume: 1,
      muted: false,
    };
  }
  function soundDialog(
    asset?: SoundAsset,
    clip?: SoundClip,
    region = asset?.regions[0],
  ) {
    if (!asset) {
      files.click();
      return;
    }
    if (!region) return;
    seek(time);
    audioDraft = clip ?? newSound(asset, region);
  }
  function saveSound(c: SoundClip, remove = false, keepTime = false) {
    audioDraft = undefined;
    if (remove && soundId === c.id) soundId = "";
    const at = remove || keepTime ? time : c.start;
    update((d) => {
      const list = (d.audioClips ??= []);
      const index = list.findIndex((k) => k.id === c.id);
      if (remove) list.splice(index, 1);
      else if (index >= 0) list[index] = c;
      else list.push(c);
    });
    tab = "Timeline";
    seek(at);
  }
  function moveSound(e: PointerEvent, c: SoundClip) {
    if (e.button !== 0) return;
    suppressSoundClick = false;
    const button = e.currentTarget as HTMLButtonElement;
    button.setPointerCapture(e.pointerId);
    const width = button.parentElement!.getBoundingClientRect().width;
    seek(c.start);
    drag = (m) => {
      if (!audioDrag && Math.abs(m.clientX - e.clientX) < 3) return;
      const start = Math.max(
        0,
        Math.min(
          span,
          Math.round(
            (c.start + ((m.clientX - e.clientX) * span) / width) * 100,
          ) / 100,
        ),
      );
      audioDrag = { ...c, start };
      seek(start);
    };
  }
  async function addSounds(list: File[], place: boolean) {
    try {
      const at = time;
      const assets = await importAudio(list);
      browseSheet("");
      update((d) => (d.sounds ??= []).push(...assets));
      if (assets.length === 1 && assets[0].map) {
        browseSheet(assets[0].id);
        seek(at);
      } else if (place && assets.length === 1) {
        seek(at);
        soundDialog(assets[0]);
      }
    } catch (e) {
      error(e);
    }
  }

  let s = $state.raw(blank()),
    selected = $state.raw(""),
    ready = $state.raw(false),
    clipId = $state.raw(""),
    time = $state.raw(0),
    playing = $state.raw(false),
    preview = $state.raw(false);
  const activeSound = $derived(s.audioClips?.find((c) => c.id === soundId));
  let stage: HTMLDivElement,
    host: HTMLDivElement,
    files: HTMLInputElement,
    project: HTMLInputElement;
  let vw = $state.raw(0),
    vh = $state.raw(0),
    zoom = $state.raw(1),
    px = $state.raw(0),
    py = $state.raw(0),
    hand = $state.raw(false),
    tab = $state.raw("Assets"),
    message = $state.raw("Loading renderer…");
  let past: Scene[] = $state.raw([]),
    future: Scene[] = $state.raw([]);
  let drag: ((e: PointerEvent) => void) | undefined;
  let timer: ReturnType<typeof setTimeout>;
  function notify(msg: string) {
    message = msg;
    clearTimeout(timer);
    timer = setTimeout(() => (message = ""), 4500);
  }
  function error(e: unknown) {
    notify(e instanceof Error ? e.message : String(e));
  }
  function fit() {
    zoom = 1;
    px = py = 0;
  }
  let continuous = $state(false);
  let debugRig = $state("");
  let solo = $state(false);
  let soloTime = $state(0);
  const obj = $derived(s.items.find((i) => i.id === selected));
  let scrubbingClip = $state(false);
  const soloSettings = $derived(
    solo && obj?.playback
      ? {
          ...obj.playback,
          start: 0,
          cues: [],
          autoPlay: true,
          loop: !scrubbingClip && obj.playback.loop,
        }
      : undefined,
  );
  function previewClip() {
    if (!solo) {
      stop();
      solo = true;
      soloTime = 0;
    }
    if (!playing && live && soloTime >= live.end) soloTime = 0;
    scrubbingClip = false;
    playing = !playing;
  }
  let sources = $state.raw<Sources>({});
  let scriptFile = $state("");
  let scriptStatus = $state("");
  let scriptTabs = $state.raw<string[]>([]);
  $effect(() => {
    if (editingScript && scriptFile && !scriptTabs.includes(scriptFile))
      scriptTabs = [...scriptTabs, scriptFile];
  });
  function closeScript(file: string) {
    const index = scriptTabs.indexOf(file);
    scriptTabs = scriptTabs.filter((f) => f !== file);
    if (file === scriptFile) {
      if (!scriptTabs.length) tab = "Assets";
      else scriptFile = scriptTabs[Math.min(index, scriptTabs.length - 1)];
    }
  }

  let schemas = $state.raw<Record<string, Plugin>>({});
  let logs = $state.raw<string[]>([]);
  let trusted = true;
  let compiling = $state(false);
  let run = $state.raw<ReturnType<typeof runScripts>>();
  const editingScript = $derived(tab === "Scripts" && !run && !playing);
  let generation = 0;
  let hovering = "",
    pressed = "";
  function logLine(line: string) {
    logs = [line, ...logs.slice(0, 49)];
  }
  function storeFields(name: string, fields: Plugin) {
    schemas = { ...schemas, [name]: fields };
  }
  const registry = $derived.by(() => {
    const result = new ComponentRegistry();
    for (const [name, plugin] of Object.entries(schemas))
      result.register(name, plugin);
    return result;
  });
  function showScript(name: string) {
    stop();
    scriptFile = name;
    tab = "Scripts";
  }
  function reviseScript(file: string, to?: string) {
    const docs = workspaces.flatMap((w) => [w.doc, ...w.past, ...w.future]);
    const refs = docs
      .flatMap((d) => [
        ...d.items,
        ...(d.prefabs ?? []).flatMap((p) => p.items),
      ])
      .flatMap((i) => i.components ?? [])
      .filter((c) => c.script === file);
    if (!to && refs.length)
      return "Script in use in a scene, prefab or undo history";
    if (!Object.hasOwn(sources, file) || run || compiling) return "Unavailable";
    const next = { ...sources };
    const plugins = { ...schemas };
    if (to) {
      next[to] = next[file];
      for (const c of refs) c.script = to;
      // Refresh raw scene references so the Inspector sees renamed bindings.
      if (refs.length) {
        s = structuredClone(s);
        slots = [...slots];
      }
    }
    delete next[file];
    delete plugins[file];
    closeScript(file);
    sources = next;
    schemas = plugins;
    if (scriptFile === file) scriptFile = Object.keys(next)[0] ?? "";
    if (to) showScript(to);
    return "";
  }
  function changeScript(name: string, code: string) {
    stop();
    const next = { ...schemas };
    delete next[name];
    schemas = next;
    sources = { ...sources, [name]: code };
  }
  const inspecting = new Map<string, string>();
  $effect(() => {
    const docs = sources;
    for (const name of Object.keys(docs)) {
      if (
        inspecting.get(name) === docs[name] ||
        schemas[name] ||
        (editingScript && name === scriptFile)
      )
        continue;
      inspecting.set(name, docs[name]);
      import("../scripting/ide")
        .then((ide) => ide.inspect(name, docs[name]))
        .then((result) => {
          if (sources[name] === docs[name]) storeFields(name, result.plugin);
        })
        .catch(error)
        .finally(() => {
          if (inspecting.get(name) === docs[name]) inspecting.delete(name);
        });
    }
  });
  function componentChange(index: number, change: (binding: Binding) => void) {
    update((d) =>
      change(d.items.find((i) => i.id === selected)!.components![index]),
    );
  }
  function teardown() {
    generation++;
    compiling = false;
    run?.dispose();
    run = undefined;
    hovering = pressed = "";
  }
  function scriptHit(e: PointerEvent) {
    const box = stage.getBoundingClientRect();
    const scene = time ? poseAt(s, time) : structuredClone(s);
    for (const i of scene.items) {
      const offset = run?.poses.get(i.id);
      if (offset) {
        i.x += offset.x;
        i.y += offset.y;
        i.rotation += offset.rotation;
        if (offset.flip) i.stretchX = -(i.stretchX ?? 1);
      }
    }
    return (
      hit(scene, (e.clientX - box.left) / z, (e.clientY - box.top) / z)?.id ??
      ""
    );
  }
  function hover(id: string) {
    if (!run || !playing || id === hovering) return;
    if (hovering) run.event("onPointerOut", hovering);
    if (id) run.event("onPointerOver", id);
    hovering = id;
  }
  function scriptUp(e: PointerEvent) {
    if (!run || !playing || !pressed) return;
    run.event("onPointerUp", pressed);
    if (scriptHit(e) === pressed) run.event("onClick", pressed);
    pressed = "";
  }
  let folder = $state.raw<ProjectFolder>();
  let saving = $state(false);
  let folderInput: HTMLInputElement;
  let fileMenu: HTMLDetailsElement;
  function folderError(e: unknown) {
    if (e instanceof DOMException && e.name === "AbortError") return;
    if (e instanceof DOMException && e.name === "NotFoundError")
      notify(
        "Project file missing. Choose the folder containing a .project.orbit file or project.json.",
      );
    else error(e);
  }
  const movedPaths = new Set<string>();
  function retirePath(path: string) {
    if (folder?.snapshot[path]) movedPaths.add(path);
  }
  let directories = $state.raw<string[]>([]);
  const browserState = () =>
    JSON.stringify({ directories, paths: workspaces.map((w) => w.path) });
  function setPaths(paths: Map<string, string>) {
    slots = slots.map((w) => ({
      ...w,
      namedPath: w.namedPath || paths.has(w.path),
      path: paths.get(w.path) ?? w.path,
    }));
  }
  let saved = $state.raw<{
    docs: Scene[];
    sources: typeof sources;
    enabled: typeof enabled;
    browser: string;
    grid: string;
  }>();
  function snapshotState() {
    return {
      docs: workspaces.map((w) => w.doc),
      sources,
      enabled,
      browser: browserState(),
      grid: JSON.stringify(preferences.grid),
    };
  }
  async function resetProject(close = false) {
    if (
      dirty &&
      !(await ask({
        title: close ? "Close project" : "New project",
        message: "Discard unsaved changes?",
        detail: "Changes in all scenes and scripts will be lost.",
        action: "Discard changes",
      }))
    )
      return;
    stop();
    if (self.MonacoEnvironment)
      (await import("../scripting/ide")).resetModels();
    folder = undefined;
    packageJson = undefined;
    enabled = [];
    sources = {};
    schemas = {};
    scriptStatus = "";
    scriptFile = "";
    scriptTabs = [];
    logs = [];
    nativeClipboard = undefined;
    trusted = true;
    movedPaths.clear();
    directories = [];
    preferences.set();
    activate([workspace(blank())], 0);
    message = "";
    saved = snapshotState();
  }
  function duplicateScene() {
    const doc = structuredClone(s);
    doc.name += " Copy";
    activate([...workspaces, workspace(doc)], slots.length);
  }
  async function replaceProject(
    name: string,
    load: () => ReturnType<typeof openProject>,
    next?: ProjectFolder,
  ) {
    if (
      !(await ask({
        title: "Open project",
        message: `Replace the current project with “${name}”?`,
        detail: "Unsaved changes to all scenes will be lost.",
        action: "Open project",
      }))
    )
      return;
    try {
      opening = true;
      stop();
      const loaded = await load();
      if (tab === "Scripts") tab = "Assets";
      if (self.MonacoEnvironment)
        (await import("../scripting/ide")).resetModels();
      nativeClipboard = undefined;
      loaded.scenes.forEach(upgradeCamera);
      movedPaths.clear();
      directories = loaded.directories;
      preferences.set(loaded.editor?.grid);
      enabled = loaded.enabled;
      packageJson = loaded.packageJson;
      sources = loaded.scripts;
      scriptStatus = "";
      scriptTabs = [];
      scriptFile = Object.keys(sources)[0] ?? "";
      schemas = {};
      logs = [];
      trusted = false;
      folder = next;
      activate(
        loaded.scenes.map((doc, i) =>
          workspace(doc, loaded.sceneFiles?.[i] ?? loaded.paths?.[i]),
        ),
        loaded.active,
      );
      saved = snapshotState();
      if (loaded.repaired) saved.grid = "";
      message = loaded.repaired
        ? "Files relinked. Save to keep replacements."
        : "";
    } catch (err) {
      folderError(err);
    } finally {
      opening = false;
    }
  }
  async function chooseFolder() {
    fileMenu.open = false;
    if (!folderPicker) {
      folderInput.click();
      return;
    }
    try {
      const handle = await folderPicker({ mode: "readwrite" });
      const next = await openFolder(handle);
      await replaceProject(
        handle.name,
        () => readProjectFiles(next.snapshot),
        next,
      );
    } catch (e) {
      folderError(e);
    }
  }
  async function importDirectory(files: File[]) {
    if (!files.length) return;
    const paths = new Map(
      files.map((f) => [f.webkitRelativePath.split("/").slice(1).join("/"), f]),
    );
    await replaceProject(
      files[0].webkitRelativePath.split("/")[0],
      async () => {
        const data = await loadFolderFiles(
          async (path) => {
            const file = paths.get(path);
            if (!file)
              throw new DOMException("Missing " + path, "NotFoundError");
            return new Uint8Array(await file.arrayBuffer());
          },
          Array.from(paths.keys()).filter(
            (k) =>
              k === "package.json" ||
              /^scripts\/(?:[A-Za-z_]\w*\/)*[A-Za-z_]\w*\.ts$/.test(k),
          ),
          manifestName(paths.keys()),
          true,
        );
        return readProjectFiles(data);
      },
    );
  }
  async function saveFolder(asNew = false) {
    fileMenu.open = false;
    if (!folderPicker || saving) return;
    saving = true;
    try {
      const dest =
        asNew || !folder
          ? { handle: await folderPicker({ mode: "readwrite" }), snapshot: {} }
          : folder;
      const name = Object.keys(dest.snapshot).length
        ? manifestName(Object.keys(dest.snapshot))
        : "main.project.orbit";
      const checkpoint = snapshotState();
      const files = projectFiles(
        workspaces.map((w) => w.doc),
        activeScene,
        sources,
        name === "project.json"
          ? true
          : { name, paths: workspaces.map((w) => w.path) },
        enabled,
        packageJson,
      );
      projectIO.writeSettings(files, preferences.grid, directories);
      const retired = Object.keys(dest.snapshot).filter(
        (path) =>
          ((path.startsWith("scripts/") && path.endsWith(".ts")) ||
            movedPaths.has(path)) &&
          !Object.hasOwn(files, path),
      );
      if (
        retired.length &&
        !(await ask({
          title: "Sync project files",
          message: "Remove the listed old paths from disk after saving?",
          detail: retired.join(", "),
          action: "Save and remove",
        }))
      )
        return;
      const written = await writeFolder(dest, files, retired);
      movedPaths.clear();
      folder = dest;
      saved = checkpoint;
      notify(written ? "Saved to " + dest.handle.name : "Already saved");
    } catch (e) {
      folderError(e);
    } finally {
      saving = false;
    }
  }

  const playerBase = new URL("/player/", location.origin);
  async function snapshot(scene: Scene, settings: Settings) {
    const doc = buildScene(scene, settings);
    const files = projectIO.sceneFiles(doc, true);
    const modules = activeModules([doc], enabled);
    const build = await prepare(doc, sources, async (...args) =>
      (await import("../scripting/ide")).inspect(...args),
    );
    return {
      files,
      config: {
        ...settings,
        title: settings.title.trim() || doc.name,
        modules,
        build,
      },
    };
  }
  async function buildWeb(index: number, settings: Settings) {
    const { files, config } = await snapshot(workspaces[index].doc, settings);
    const output = await webFiles(files, config, playerBase);
    const { zipSync } = await import("fflate");
    const { saveBlob } = await import("../services/project/files");
    const zip = zipSync(output, { level: 6 });
    saveBlob(
      config.title.replace(/[^a-z0-9_-]/gi, "_") + "-web.zip",
      new Blob([new Uint8Array(zip)], { type: "application/zip" }),
    );
    return {
      bytes: zip.length,
      modules: config.modules,
      files: Object.entries(output)
        .map(([name, data]) => ({ name, size: data.length }))
        .sort((a, b) => b.size - a.size),
    };
  }
  function openPreview(index = activeScene, settings: Settings = defaults) {
    const target = window.open(
      new URL("index.html#preview", playerBase),
      "_blank",
    );
    if (!target) return notify("Allow popups to open the player");
    const doc = workspaces[index].doc;
    function clean() {
      window.removeEventListener("message", receive);
      clearTimeout(timer);
    }
    async function receive(e: MessageEvent) {
      if (
        e.origin !== location.origin ||
        e.source !== target ||
        e.data !== "orbit-ready"
      )
        return;
      clean();
      try {
        target?.postMessage(
          { type: "orbit-game", ...(await snapshot(doc, settings)) },
          location.origin,
        );
      } catch (error) {
        target?.postMessage(
          { type: "orbit-game", error: String(error) },
          location.origin,
        );
      }
    }
    const timer = setTimeout(clean, 60000);
    window.addEventListener("message", receive);
  }
  async function exportDeveloperProject() {
    fileMenu.open = false;
    try {
      const files = projectFiles(
        workspaces.map((w) => w.doc),
        activeScene,
        sources,
        { name: "demo.project.orbit", paths: workspaces.map((w) => w.path) },
        enabled,
        packageJson,
      );
      const { exportDeveloper } =
        await import("../services/project/DeveloperExport");
      exportDeveloper(files);
    } catch (e) {
      folderError(e);
    }
  }
  function saveCurrent() {
    if (folder) void saveFolder();
    else saveProject();
  }
  function stop() {
    teardown();
    mixer.stop();
    continuous = false;
    solo = false;
    scrubbingClip = false;
    playing = false;
    clipId = "";
    preview = false;
    time = 0;
  }
  let panel = $state<"Particles" | "Tiles" | undefined>();
  function select(id = "") {
    pickedAsset = "";
    if (id && panel === "Tiles" && !s.items.find((i) => i.id === id)?.tilemap)
      panel = undefined;
    tiles.selection = [];
    tiles.hover = -1;
    soundId = "";
    adding = false;
    selection = id ? [id] : [];
    field = "x";
    selected = id;
    clipId = "";
    stop();
  }
  function workspace(doc: Scene, path?: string) {
    return {
      doc,
      guides: new Guides(),
      namedPath: !!path,
      path: path ?? "scenes/" + uid() + ".scene.orbit",
      past: [] as Scene[],
      future: [] as Scene[],
      length: 3,
      tab: "Assets",
      selected: doc.items.length >= 100 ? "" : (doc.items.at(-1)?.id ?? ""),
    };
  }
  let slots = $state.raw([workspace(blank())]);
  let activeScene = $state(0);
  let packageJson: Record<string, unknown> | undefined;
  let enabled = $state.raw<ModuleId[]>([]);
  let packagesOpen = $state(false);
  const packageRows = $derived.by(() => {
    const docs = workspaces.map((w) => w.doc);
    const active = activeModules(docs, enabled);
    return moduleIds.map((id) => ({
      id,
      active: active.includes(id),
      users: docs.flatMap((doc) =>
        usesModule(doc, id).map((name) => doc.name + " · " + name),
      ),
    }));
  });
  async function toggleModule(id: ModuleId) {
    const row = packageRows.find((r) => r.id === id);
    if (!row || row.users.length) return;
    if (row.active) enabled = enabled.filter((k) => k !== id);
    else {
      await runtimePlugins.load(id);
      if (!enabled.includes(id)) enabled = [...enabled, id];
    }
  }
  let opening = $state(false);
  const workspaces = $derived(
    slots.map((slot, i) =>
      i === activeScene
        ? {
            ...slot,
            doc: s,
            path: slot.path,
            past,
            future,
            length,
            tab,
            selected,
          }
        : slot,
    ),
  );
  function activate(next: ReturnType<typeof workspace>[], index: number) {
    tiles.selection = [];
    tiles.hover = -1;
    const current = next[index];
    slots = next;
    activeScene = index;
    autoKey = false;
    selectedFrames = [];
    adding = false;
    pickedAsset = "";
    sheetId = "";
    search = "";
    clearClipboard();
    collapsed =
      current.doc.items.length >= 100
        ? current.doc.items.filter((i) => i.group).map((i) => i.id)
        : [];
    layerPanel = false;
    debugRig = "";
    alignment = [];
    drag = undefined;
    s = current.doc;
    fit();
    select(current.selected);
    past = current.past;
    future = current.future;
    length = current.length;
    panel = undefined;
    tab = current.tab;
    setTool("v");
  }
  function addScene() {
    const doc = blank();
    const names = new Set(workspaces.map((w) => w.doc.name));
    for (let i = 2; names.has(doc.name); i++) doc.name = "Untitled " + i;
    activate([...workspaces, workspace(doc)], slots.length);
  }
  async function deleteScene() {
    if (
      slots.length < 2 ||
      !(await ask({
        title: "Delete scene",
        message: `Delete “${s.name}” from this project?`,
        detail: "This removes its objects and history. This cannot be undone.",
        action: "Delete scene",
      }))
    )
      return;
    activate(
      workspaces.filter((_, i) => i !== activeScene),
      Math.max(0, activeScene - 1),
    );
  }
  function saveProject() {
    try {
      download(
        s,
        true,
        workspaces.map((w) => w.doc),
        sources,
        enabled,
        packageJson,
        preferences.grid,
        directories,
        workspaces.some((w) => w.namedPath)
          ? workspaces.map((w) => w.path)
          : undefined,
      );
      saved = snapshotState();
    } catch (e) {
      error(e);
    }
  }
  onMount(() => {
    let disposed = false;
    let initialized = false;
    let frame = 0,
      last = 0;
    function loop(now: number) {
      if (playing && solo && live && obj?.playback) {
        ({ time: soloTime, playing } = advance(
          soloTime,
          (now - last) / 1000,
          live.end,
          obj.playback.loop,
        ));
      } else if (playing) {
        run?.tick(Math.min(0.1, (now - last) / 1000));
        ({ time, playing } = advance(
          time,
          (now - last) / 1000,
          end,
          continuous,
        ));
        if (!playing) mixer.stop();
      }
      last = now;
      frame = requestAnimationFrame(loop);
    }
    async function init() {
      await app.init({
        width: 1280,
        height: 720,
        autoStart: false,
        preference: "webgl",
        antialias: true,
        backgroundAlpha: 0,
      });
      initialized = true;
      if (disposed) {
        services.dispose();
        return;
      }
      host.append(app.canvas);
      activate([workspace(blank())], 0);
      saved = snapshotState();
      ready = true;
      message = "";

      loop(performance.now());
    }
    init().catch((e) => (message = "Renderer: " + String(e)));
    return () => {
      disposed = true;
      mixer.stop();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      teardown();
      if (initialized) services.dispose();
    };
  });
  const z = $derived(fitScale(s, vw, vh) * (playing && !solo ? 1 : zoom));
  const timelineEdit = $derived(tab === "Timeline" && !playing && !solo);
  const frame = $derived(
    sceneFrame(
      s,
      vw,
      vh,
      z,
      px,
      py,
      playing || (preview && !timelineEdit && !solo && panel !== "Particles"),
    ),
  );
  const marquee = createMarquee();
  function zoomAt(e: WheelEvent) {
    if (playing) return;
    const rect = stage.getBoundingClientRect();
    const next = Math.min(
      8,
      Math.max(0.01, zoom * Math.exp(-e.deltaY * 0.001)),
    );
    const dx = e.clientX - rect.left - (s.width * z) / 2,
      dy = e.clientY - rect.top - (s.height * z) / 2;
    px += dx * (1 - next / zoom);
    py += dy * (1 - next / zoom);
    zoom = next;
  }
  function frameAll() {
    const boxes = posed.items
      .filter((i) => !i.parent && i.visible)
      .map((i) => bounds(posed, i));
    boxes.push({
      left: 0,
      top: 0,
      right: s.width,
      bottom: s.height,
      x: s.width / 2,
      y: s.height / 2,
      width: s.width,
      height: s.height,
    });
    ({ zoom, px, py } = focusBounds(s, vw, vh, encompass(boxes)));
  }
  function selectAll(invert = false) {
    choose(
      selectable(s)
        .map((i) => i.id)
        .filter((id) => !invert || !selection.includes(id)),
    );
  }
  const end = $derived(duration(s));
  let autoKey = $state(false);

  const posed = $derived(timelineEdit ? poseAt(s, time) : s);
  let field = $state<Field>("x");
  let length = $state(3);
  const span = $derived(Math.max(length, Math.ceil(end)));
  const fields = $derived(channels(obj));
  const tracks = $derived(
    new Map(fields.map((f) => [f, obj ? readTrack(s, obj, f) : []])),
  );
  const keys = $derived(tracks.get(field)!);
  const current = $derived(keys.find((k) => k.id === clipId));
  const frameTimes = $derived(
    [
      ...new Set([
        ...(obj?.playback?.cues.map((c) => c.time) ?? []),
        ...[...tracks.values()].flat().map((k) => k.time),
      ]),
    ].sort((a, b) => a - b),
  );
  const step = $derived(span <= 5 ? 0.5 : span <= 10 ? 1 : Math.ceil(span / 8));
  function seek(t: number) {
    teardown();
    mixer.stop();
    continuous = false;
    solo = false;
    playing = false;
    time = Math.max(0, Math.min(span, t));
    preview = time > 0;
    clipId = "";
  }
  function focusKey(f: Field, k: Frame) {
    field = f;
    seek(k.time);
    clipId = k.id;
    tab = "Timeline";
  }
  function value(f: Field) {
    return sample(tracks.get(f)!, time, obj?.[f] ?? 0);
  }
  function saveTrack(f: Field, list: Frame[], record = true) {
    update((d) => writeTrack(d, selected, f, list), record);
  }
  function insert(f: Field, t = time, v?: number) {
    if (!obj || blocked(obj)) return;
    const at = round(t);
    const list = [...tracks.get(f)!];
    const found = list.find((k) => Math.abs(k.time - at) < 1e-6);
    if (found && v === undefined) {
      focusKey(f, found);
      return;
    }
    const k = {
      id: found?.id ?? (at === 0 ? "base-" + f : uid()),
      time: at,
      value: v ?? sample(list, at, obj[f] ?? 0),
      ease: found?.ease ?? "none",
    };
    if (!list.length && at > 0)
      list.push({ id: "base-" + f, time: 0, value: obj[f] ?? 0, ease: "none" });
    if (found) list.splice(list.indexOf(found), 1);
    list.push(k);
    saveTrack(
      f,
      list.sort((a, b) => a.time - b.time),
    );
    focusKey(f, k);
  }
  function property(k: (typeof props)[number] | Field, n: number) {
    if (!Number.isFinite(n)) return;
    const v = number(k, n);
    if (
      k !== "anchorX" &&
      k !== "anchorY" &&
      tab === "Timeline" &&
      (time > 0 || tracks.get(k)!.length)
    )
      insert(k, time, v);
    else edit({ [k]: v });
  }
  function modify(patch: Partial<Frame>, record = true) {
    if (!current || (obj && blocked(obj))) return;
    const i = keys.indexOf(current);
    const k = { ...current, ...patch };
    if (!Number.isFinite(k.time) || !Number.isFinite(k.value)) return;
    if (patch.time !== undefined) {
      if (i === 0) return;
      k.time = Math.max(
        keys[i - 1].time + 0.001,
        Math.min(k.time, (keys[i + 1]?.time ?? Infinity) - 0.001),
      );
      k.time = round(k.time);
      length = Math.max(length, Math.ceil(k.time));
    }
    if (patch.value !== undefined) k.value = number(field, k.value);
    saveTrack(
      field,
      keys.map((a) => (a === current ? k : a)),
      record,
    );
    focusKey(field, k);
  }
  function deleteKey() {
    if (!current || (obj && blocked(obj))) return;
    if (current.time === 0 && keys.length > 1) {
      notify(
        "The first key holds the starting value. Remove later keys first.",
      );
      return;
    }
    const t = time;
    saveTrack(
      field,
      keys.filter((k) => k !== current),
    );
    seek(t);
  }
  function slide(e: PointerEvent, f: Field, k: Frame) {
    focusKey(f, k);
    if (k.time === 0 || (obj && blocked(obj))) return;
    length = span;
    const width = (e.currentTarget as HTMLElement).parentElement!.clientWidth;
    const origin = s,
      limit = span;
    drag = (m) => {
      const t =
        Math.round((k.time + ((m.clientX - e.clientX) * limit) / width) * 100) /
        100;
      if (Math.abs(m.clientX - e.clientX) > 2 || s !== origin)
        modify({ time: Math.min(limit, t) }, s === origin);
    };
  }
  function atPointer(e: MouseEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return Math.max(
      0,
      Math.min(
        span,
        Math.round((((e.clientX - rect.left) * span) / rect.width) * 100) / 100,
      ),
    );
  }
  function scrub(e: PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    seek(atPointer(e));
    drag = (m) =>
      seek(
        Math.round((((m.clientX - rect.left) * span) / rect.width) * 100) / 100,
      );
  }
  $effect(() => {
    if (ready && !opening) {
      refresh(
        soloSettings
          ? {
              ...s,
              items: s.items.map((i) =>
                i.id === selected ? { ...i, playback: soloSettings } : i,
              ),
            }
          : s,
        debugRig === selected ? debugRig : undefined,
      );
      prune(
        new Set(
          workspaces
            .flatMap((w) => [...w.past, w.doc, ...w.future])
            .flatMap((d) =>
              [...d.assets, ...(d.sounds ?? []), ...(d.fonts ?? [])].map(
                (a) => a.id,
              ),
            ),
        ),
      );
    }
  });
  $effect(() => {
    if (ready && s)
      render(
        frame,
        time,
        solo ? selected : undefined,
        soloTime,
        run?.poses,
        run?.actions,
        preview && !timelineEdit && !solo && (panel !== "Particles" || playing),
        run?.camera,
        continuous,
        run?.syncPhysics,
        run?.texts,
      );
  });
  function update(fn: (d: Scene) => void, record = true) {
    try {
      const next = structuredClone(s);
      fn(next);
      commitScene(next, record);
    } catch (e) {
      error(e);
    }
  }
  function commitScene(next: Scene, record: boolean) {
    for (const i of next.items) {
      const c = cameraOf(i, true);
      if (c?.target && !next.items.some((t) => t.id === c.target))
        delete c.target;
    }
    if (
      next.activeCamera &&
      !next.items.some((i) => cameraOf(i) && i.id === next.activeCamera)
    )
      next.activeCamera = next.items.find((i) => cameraOf(i))?.id;
    check(next);
    if (record) {
      ({ past, future } = recordChange(past, s));
    }
    stop();
    s = next;
  }
  function undo(redo = false) {
    const change = stepHistory({ past, future }, s, redo);
    if (!change) return;
    ({ past, future, scene: s } = change);
    if (soundId && s.audioClips?.some((c) => c.id === soundId)) {
      seek(time);
      return;
    }
    const preserved = selection.filter((id) =>
      s.items.some((i) => i.id === id),
    );
    if (preserved.length > 1) choose(preserved);
    else select(s.items.find((i) => i.id === selected)?.id);
  }
  function edit(values: Partial<Item>, id = selected, record = true) {
    update((d) => {
      const i = d.items.find((i) => i.id === id)!;
      Object.assign(i, values);
      if ("camera" in values) setCamera(i, values.camera);
    }, record);
  }
  let selection = $state.raw<string[]>([]);
  let collapsed = $state.raw<string[]>([]);
  let revealRevision = $state(0);
  let layerPanel = $state(false);
  let tool = $state("v");
  const preferences = createPreferences();
  const dirty = $derived(
    !!saved &&
      (saved.docs.length !== workspaces.length ||
        saved.docs.some((doc, i) => workspaces[i]?.doc !== doc) ||
        saved.sources !== sources ||
        saved.enabled !== enabled ||
        saved.browser !== browserState() ||
        saved.grid !== JSON.stringify(preferences.grid)),
  );

  const rows = $derived(tree(s, collapsed, true));
  const chosen = $derived(roots(s, selection));
  const keyPose = $derived(
    timelineEdit &&
      (autoKey ||
        time > 0 ||
        !!current ||
        chosen.some(
          (i) => i.keyed?.length || s.clips.some((c) => c.target === i.id),
        )),
  );
  const outlines = $derived(
    roots(posed, selection)
      .filter((i) => [i, ...ancestors(s, i)].every((n) => n.visible))
      .map((item) => outline(item)),
  );
  function choose(ids: string[]) {
    const at = time;
    select(ids.at(-1));
    selection = ids;
    if (tab === "Timeline") seek(at);
  }
  function pick(id: string, e: MouseEvent) {
    choose(extendSelection(e) ? toggleSelection(selection, id) : [id]);
  }
  function blocked(i: Item) {
    return [i, ...ancestors(s, i)].some((a) => a.locked);
  }
  function addEmitter(fresh: boolean) {
    const id = fresh ? uid() : selected;
    if (!id) return;
    update((d) => {
      if (fresh)
        d.items.push({
          ...sprite("", "Particle Emitter", d.width / 2, d.height / 2),
          id,
          group: true,
        });
      const item = d.items.find((i) => i.id === id)!;
      (item.nativeComponents ??= []).push(makeNative("orbit.particles"));
    });
    select(id);
    panel = "Particles";
  }
  function createGroup(empty = false) {
    const id = uid();
    if (!empty && (!chosen.length || chosen.some(blocked))) return;
    update((d) => group(d, empty ? [] : selection, id));
    if (s.items.some((i) => i.id === id)) select(id);
    layerPanel = false;
  }
  type Question = {
    title: string;
    message: string;
    detail: string;
    action: string;
  };
  let question = $state.raw<
    (Question & { finish: (ok: boolean) => void }) | null
  >(null);
  function ask(options: Question) {
    return new Promise<boolean>((resolve) => {
      question = {
        ...options,
        finish(ok) {
          question = null;
          resolve(ok);
        },
      };
    });
  }
  async function dissolve() {
    if (!obj?.group || blocked(obj)) return;
    const animated =
      obj.keyed?.length || s.clips.some((c) => c.target === obj.id);
    if (
      animated &&
      !(await ask({
        title: "Ungroup container?",
        message: `Ungroup “${obj.name}” and delete its animation?`,
        detail: "Child objects will keep their own animations.",
        action: "Ungroup & delete animation",
      }))
    )
      return;
    const ids = s.items.filter((i) => i.parent === selected).map((i) => i.id);
    const g = obj;
    update((d) => ungroup(d, g));
    if (!s.items.some((i) => i.id === g.id)) choose(ids);
  }
  const { copySelection, pasteSelection, duplicate, clearClipboard } =
    createClipboard(
      () => (chosen.length ? { scene: s, ids: selection } : undefined),
      update,
      choose,
    );
  function paintCells(
    indices: Iterable<number>,
    value: string | null | undefined,
  ) {
    if (
      !obj?.tilemap ||
      value === undefined ||
      blocked(obj) ||
      !obj.visible ||
      preview
    )
      return;
    const m = obj.tilemap,
      cells = tiles.collision
        ? (m.collisions?.slice() ??
          Array<string | null>(m.cells.length).fill(null))
        : m.cells.slice();
    if (tiles.collision && value !== null) value = tiles.kind;
    let changed = false;
    for (const i of indices)
      if (i >= 0 && i < cells.length && cells[i] !== value) {
        cells[i] = value;
        changed = true;
      }
    if (changed)
      edit({
        tilemap: tiles.collision
          ? {
              ...m,
              collisions: cells.some(Boolean)
                ? (cells as (CollisionKind | null)[])
                : undefined,
            }
          : { ...m, cells },
      });
  }
  function remove() {
    if (panel === "Tiles" && obj?.tilemap && tiles.selection.length) {
      paintCells(tiles.selection, null);
      return;
    }
    if (activeSound) {
      saveSound(activeSound, true);
      return;
    }
    if (current && tab === "Timeline") {
      deleteKey();
      return;
    }
    if (!chosen.length || chosen.some(blocked)) return;
    const ids = new Set(subtree(s, selection).map((i) => i.id));
    update((d) => {
      d.items = d.items.filter((i) => !ids.has(i.id));
      d.clips = d.clips.filter((c) => !ids.has(c.target));
    });
    select();
  }
  let moving = $state(""),
    inside = $state(""),
    slot = $state(-1);
  function order(delta: number) {
    if (!obj) return;
    const siblings = s.items.filter((i) => i.parent === obj?.parent);
    const target = siblings[siblings.indexOf(obj) + delta];
    if (!target) return;
    update((d) => {
      const a = d.items.findIndex((i) => i.id === selected),
        b = d.items.findIndex((i) => i.id === target.id);
      [d.items[a], d.items[b]] = [d.items[b], d.items[a]];
    });
  }
  let afterRow = false;
  function locateSlot(e: DragEvent) {
    if (!moving) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    inside = "";
    slot = rows.length;
    afterRow = false;
    const elements = (e.currentTarget as HTMLElement).querySelectorAll(".row");
    for (let j = 0; j < elements.length; j++) {
      const rect = elements[j].getBoundingClientRect();
      const fraction = (e.clientY - rect.top) / rect.height;
      if (fraction > 1) continue;
      if (rows[j].item.group && fraction > 0.22 && fraction < 0.78) {
        inside = rows[j].item.id;
        slot = -1;
      } else {
        afterRow =
          fraction > 0.5 &&
          (!rows[j].item.group || rows[j + 1]?.depth !== rows[j].depth + 1);
        slot = j + (afterRow ? 1 : 0);
      }
      return;
    }
  }
  function endMove() {
    moving = "";
    inside = "";
    slot = -1;
  }
  function dropRow(e: DragEvent) {
    const script = e.dataTransfer?.getData("orbit-script");
    if (script) {
      const id = (e.target as HTMLElement).closest<HTMLElement>("[data-object]")
        ?.dataset.object;
      const item = s.items.find((n) => n.id === id);
      const defs = schemas[script]?.components;
      if (!item || blocked(item) || playing || !defs?.length)
        return notify("Choose an editable object and a valid script");
      select(item.id);
      if (defs.length > 1)
        return notify("Choose a component from Add Component");
      const def = defs[0];
      if (def)
        edit(
          {
            components: [
              ...(item.components ?? []),
              {
                script,
                ...(def.legacy ? {} : { component: def.name }),
                enabled: true,
                values: {},
              },
            ],
          },
          item.id,
        );
      return;
    }
    if (!moving) return;
    locateSlot(e);
    const reference = rows[slot - (afterRow ? 1 : 0)]?.item;
    const parent = inside || reference?.parent;
    const id = moving;
    if (id !== reference?.id && id !== inside) {
      update((d) => {
        const i = d.items.find((n) => n.id === id)!;
        reparent(d, i, parent);
        d.items.splice(d.items.indexOf(i), 1);
        const index = reference
          ? d.items.findIndex((n) => n.id === reference.id) + (afterRow ? 0 : 1)
          : inside
            ? d.items.length
            : 0;
        d.items.splice(index, 0, i);
      });
      if (inside) collapsed = collapsed.filter((n) => n !== inside);
      select(id);
    }
    endMove();
  }
  function layerAction(id: string, action: number) {
    update((d) => {
      const layers = (d.layers ??= []);
      const index = layers.findIndex((l) => l.id === id);
      if (!id) {
        layers.push({ id: uid(), name: "Layer " + (layers.length + 1) });
        return;
      }
      if (!action) {
        layers.splice(index, 1);
        for (const item of d.items) if (item.layer === id) delete item.layer;
      } else if (layers[index + action])
        layers.splice(index + action, 0, ...layers.splice(index, 1));
    });
  }
  function setTool(k: string) {
    hand = false;
    tool = k;
  }
  function focusSelected() {
    if (!obj) return;
    ({ zoom, px, py } = focusBounds(
      s,
      vw,
      vh,
      encompass(chosen.map((i) => bounds(posed, i))),
    ));
  }
  function distribute(axis: "x" | "y") {
    if (chosen.length < 3 || chosen.some(blocked) || preview) return;
    const scene = s,
      items = chosen;
    const sorted = items
      .map((i) => ({ i, center: bounds(scene, i)[axis] }))
      .sort((a, b) => a.center - b.center);
    const start = sorted[0].center;
    const step = (sorted.at(-1)!.center - start) / (sorted.length - 1);
    update((d) => {
      sorted.slice(1, -1).forEach(({ i, center }, index) => {
        const w = world(scene, i.id);
        w[axis] += start + (index + 1) * step - center;
        Object.assign(
          d.items.find((n) => n.id === i.id)!,
          local(world(scene, i.parent), w),
        );
      });
    });
  }
  function align(axis: "x" | "y", edge: number) {
    if (!chosen.length || chosen.some(blocked)) return;
    const boxes = chosen.map((i) => bounds(s, i));
    const size = axis === "x" ? "width" : "height";
    const low =
      boxes.length === 1
        ? 0
        : Math.min(...boxes.map((b) => b[axis] - b[size] / 2));
    const high =
      boxes.length === 1
        ? axis === "x"
          ? s.width
          : s.height
        : Math.max(...boxes.map((b) => b[axis] + b[size] / 2));
    update((d) =>
      chosen.forEach((i, j) => {
        const b = boxes[j],
          w = world(s, i.id);
        w[axis] +=
          (low + high) / 2 + (edge * (high - low - b[size])) / 2 - b[axis];
        Object.assign(
          d.items.find((n) => n.id === i.id)!,
          local(world(s, i.parent), w),
        );
      }),
    );
  }
  let sheetId = $state("");
  let pickedAsset = $state("");
  const resource = $derived(
    !sheetId ? selectedResource(s, pickedAsset) : undefined,
  );
  async function removeAsset() {
    const entry = resource;
    if (!entry || question || playing) return;
    const users = assetUsers(s, entry);
    if (users.length) {
      await ask({
        title: "Asset in use",
        message: entry.name + " is used by " + users.join(", ") + ".",
        detail: "Remove or replace these references first.",
        action: "OK",
      });
      return;
    }
    const prefab = entry.kind === "prefabs";
    const before = s;
    if (
      !(await ask({
        title: prefab ? "Remove prefab?" : "Remove asset?",
        message: "Remove “" + entry.name + "” from this scene’s Assets?",
        detail: prefab
          ? "Existing instances will stay in the scene as independent objects, including their components and animations."
          : "The original file on disk will stay untouched.",
        action: "Remove",
      })) ||
      s !== before
    )
      return;
    update((d) => removeResource(d, entry));
    if (s !== before) {
      pickedAsset = "";
      clearClipboard();
    }
  }
  let search = $state(""),
    sheetName = $state(""),
    packing = $state(false);
  let packOpen = $state(false);
  let picked = $state.raw<string[]>([]);
  const soundSheet = $derived(
    s.sounds?.find((asset) => asset.map && asset.id === sheetId),
  );
  const bitmap = $derived(s.fonts?.find((f) => f.page && f.id === sheetId));
  const sheet = $derived(s.assets.find((a) => a.id === sheetId && a.frames));
  const sourceAsset = $derived(s.assets.find((a) => a.id === obj?.asset));
  let nativeClipboard = $state.raw<import("@orbit/core").NativeComponent>();
  const tiles = $state({
    collision: false,
    kind: "Solid" as CollisionKind,
    creating: false,
    grid: true,
    hover: -1,
    selection: [] as number[],
    frame: "",
    tool: "Brush" as TileTool,
  });
  const tileRegions = $derived.by(() => {
    if (!obj?.tilemap || !sourceAsset) return [];
    const t = assets.textures.get(obj.asset);
    return t ? getRegions(sourceAsset, obj.tilemap, t.width, t.height) : [];
  });
  function openTiles() {
    stop();
    setTool("v");
    panel = "Tiles";
  }
  const region = $derived(
    sourceAsset?.frames?.find((f) => f.name === (live?.key ?? obj?.frame)),
  );
  let selectedFrames = $state.raw<string[]>([]),
    anchorFrame = "",
    creating = $state(false),
    sequenceName = $state(""),
    adding = $state(false);
  let cue = $state.raw<Cue | undefined>();
  let draftCue = $state<Cue>({ name: "", frame: undefined, speed: 1, time: 0 });
  let editingCue = $state(false);
  const live = $derived(
    obj?.playback && sourceAsset
      ? sequenceAt(
          sourceAsset,
          soloSettings ?? obj.playback,
          solo ? soloTime : time,
        )
      : undefined,
  );
  const visibleFrames = $derived(
    sheet?.frames?.filter((f) =>
      f.name.toLowerCase().includes(search.toLowerCase()),
    ) ?? [],
  );
  function pickFrame(e: MouseEvent, name: string) {
    if (!sheet) return;
    const next = selectFrames(
      e,
      name,
      visibleFrames,
      selectedFrames,
      anchorFrame,
      adding,
    );
    selectedFrames = next.frames;
    anchorFrame = next.anchor;
  }
  function createSequence() {
    sequenceName =
      "Animation " + (Object.keys(sheet?.animations ?? {}).length + 1);
    creating = true;
  }
  function spawn(name: string, frames?: string[]) {
    if (!sheet) return;
    const id = sheet.id;
    const item: Item = {
      ...sprite(id, name, s.width / 2, s.height / 2),
      frame: frames?.[0] ?? sheet.animations![name][0],
      playback: playback(name),
    };
    update((d) => {
      if (frames) {
        const a = d.assets.find((a) => a.id === id)!;
        a.animations = { ...a.animations, [name]: [...frames] };
      }
      d.items.push(item);
    });
    creating = false;
    selectedFrames = [];
    adding = false;
    select(item.id);
    setTool("v");
  }
  function settings(patch: Partial<Playback>) {
    if (!obj?.playback) return;
    const p = { ...obj.playback, ...patch };
    edit({ playback: p, frame: sourceAsset!.animations?.[p.name][0] });
  }
  function reorder(name: string, frames: string[]) {
    update((d) => {
      const a = d.assets.find((a) => a.id === selectedAsset)!;
      a.animations![name] = frames;
      for (const i of d.items)
        if (i.asset === a.id && i.playback?.name === name) i.frame = frames[0];
    });
  }
  const selectedAsset = $derived(obj?.asset);
  let channel = $state<Channel>("name");
  const draftState = $derived(
    editingCue && obj?.playback && sourceAsset
      ? sequenceAt(sourceAsset, obj.playback, draftCue.time)
      : undefined,
  );
  const conflict = $derived(
    editingCue &&
      obj?.playback?.cues.some(
        (c) =>
          c !== cue &&
          c.time === round(draftCue.time) &&
          c[channel] !== undefined,
      ),
  );
  function editCue(k: Channel, at = time, frame?: number) {
    if (!obj?.playback || !sourceAsset || blocked(obj)) return;
    const t = round(at);
    tab = "Timeline";
    seek(t);
    channel = k;
    cue = obj.playback.cues.find((c) => c.time === t && c[k] !== undefined);
    const state = sequenceAt(sourceAsset, obj.playback, t);
    draftCue = {
      time: t,
      name: state.name,
      mode: cue?.mode,
      clipSpeed: cue?.clipSpeed,
      speed: state.speed,
      skin: state.skin,
      frame: frame ?? (cue ? cue.frame : state.frame),
    };
    editingCue = true;
  }
  function writeCue(k: Channel, old: Cue | undefined, next?: Cue) {
    if (!obj?.playback || blocked(obj)) return;
    const list = obj.playback.cues
      .map((c) => {
        const copy = { ...c };
        if (c === old) {
          delete copy[k];
          if (k === "name") {
            delete copy.mode;
            delete copy.clipSpeed;
          }
        }
        return copy;
      })
      .filter((c) => channelsFX.some((key) => c[key] !== undefined));
    if (next) {
      const t = round(next.time);
      const target = list.find((c) => c.time === t);
      if (target?.[k] !== undefined) {
        notify("This key already exists");
        return;
      }
      const patch = {
        time: t,
        [k]: next[k],
        ...(k === "name" ? { mode: next.mode, clipSpeed: next.clipSpeed } : {}),
      };
      if (target) Object.assign(target, patch);
      else list.push(patch);
    }
    const t = next?.time ?? old!.time;
    settings({ cues: list.sort((a, b) => a.time - b.time) });
    editingCue = false;
    length = Math.max(length, Math.ceil(t));
    seek(t);
  }
  function duplicateCue() {
    cue = undefined;
    let t = round(draftCue.time + 0.1);
    while (
      obj?.playback?.cues.some((c) => c.time === t && c[channel] !== undefined)
    )
      t = round(t + 0.1);
    draftCue.time = t;
  }
  let movingCue = $state.raw<MovingCue | undefined>();
  let skipClick = false;
  function dragCue(e: PointerEvent, k: Channel, c: Cue) {
    if (e.button !== 0 || !obj || blocked(obj)) return;
    skipClick = false;
    const button = e.currentTarget as HTMLButtonElement;
    const width = button.parentElement!.getBoundingClientRect().width;
    button.setPointerCapture(e.pointerId);
    seek(c.time);
    drag = (m) => {
      if (Math.abs(m.clientX - e.clientX) < 3 && !movingCue) return;
      const t = Math.min(
        span,
        Math.max(
          0,
          Math.round(
            (c.time + ((m.clientX - e.clientX) * span) / width) * 100,
          ) / 100,
        ),
      );
      movingCue = { key: k, c, t };
      seek(t);
    };
  }
  function dropCue() {
    marquee.clear();
    if (audioDrag) {
      suppressSoundClick = true;
      saveSound(audioDrag);
      audioDrag = undefined;
    }
    alignment = [];
    drag = undefined;
    if (!movingCue) return;
    const { key, c, t } = movingCue;
    movingCue = undefined;
    skipClick = true;
    if (t !== c.time) writeCue(key, c, { ...c, time: t });
  }
  const fxRows = $derived(playbackRows(obj, sourceAsset, movingCue));
  const fxBlocks = $derived(playbackBlocks(obj, span));
  function browseSheet(id: string) {
    anchorFrame = "";
    selectedFrames = [];
    adding = false;
    pickedAsset = "";
    sheetId = id;
    search = "";
    tab = "Assets";
  }
  function packStart() {
    picked = s.assets.filter((a) => !a.frames && !a.spine).map((a) => a.id);
    sheetName = "Atlas " + (1 + s.assets.filter((a) => a.frames).length);
    packOpen = true;
  }
  async function createAtlas() {
    packing = true;
    try {
      const asset = await pack(
        sheetName.trim(),
        s.assets.filter((a) => picked.includes(a.id)),
      );
      update((d) => d.assets.push(asset));
      browseSheet(asset.id);
      packOpen = false;
    } catch (e) {
      packOpen = false;
      error(e);
    } finally {
      packing = false;
    }
  }
  function settingsFromAsset() {
    const name = Object.keys(sourceAsset!.animations!)[0];
    edit({
      playback: playback(name),
      frame: sourceAsset!.animations![name][0],
    });
  }
  function changeAsset(id: string) {
    const asset = s.assets.find((a) => a.id === id)!;
    const name = Object.keys(asset.animations ?? {})[0];
    edit({
      asset: id,
      frame:
        name && obj?.playback
          ? asset.animations![name][0]
          : asset.frames?.[0].name,
      playback: name && obj?.playback ? playback(name) : undefined,
    });
    if (asset.frames) browseSheet(id);
    else browseSheet("");
  }
  function place(
    asset: string,
    x = s.width / 2,
    y = s.height / 2,
    frame?: string,
  ) {
    const a = s.assets.find((a) => a.id === asset);
    if (!a) return;
    const i = sprite(
      asset,
      (frame ?? a.name).replace(/\.[^.]+$/, ""),
      Math.round(x),
      Math.round(y),
    );
    if (a.spine) Object.assign(i, rigItem(a, x, y));
    if (frame) i.frame = frame;
    update((d) => d.items.push(i));
    select(i.id);
  }
  let writing = $state(false),
    draft = $state("");
  function addText(font = "Arial", x = s.width / 2, y = s.height / 2) {
    const i: Item = {
      ...sprite("", "Text", x, y),
      text: "Hello Orbit",
      font,
      fontSize: 76,
      fill: "#ffffff",
      bold: true,
      letterSpacing: 0,
      align: "center",
      stroke: "#191438",
      strokeWidth: 0,
    };
    update((d) => d.items.push(i));
    select(i.id);
    setTool("v");
  }

  async function addBitmap(
    assets: FontAsset[],
    x = s.width / 2,
    y = s.height / 2,
    character?: string,
  ) {
    const i: Item = {
      ...sprite("", "Bitmap Text", x, y),
      bitmap: true,
      text:
        character ??
        (["1", "2", "5", "0", ","].every((c) => glyphs(assets[0]).includes(c))
          ? "12,500"
          : glyphs(assets[0]).slice(0, 4).join("")),
      font: assets[0].id,
      fontSize: 96,
      letterSpacing: 0,
      align: "center",
    };
    update((d) => {
      for (const f of assets)
        if (!d.fonts?.some((n) => n.id === f.id)) (d.fonts ??= []).push(f);
      d.items.push(i);
    });
    select(i.id);
    setTool("v");
  }
  function addBitmapText() {
    const font = s.fonts?.find((f) => f.page);
    if (font) {
      browseSheet("");
      void addBitmap([font]);
    } else {
      notify("Select a bitmap font (.fnt) and its PNG page together");
      files.click();
    }
  }
  function startWriting(e: MouseEvent) {
    if (preview || !obj || obj.text === undefined || blocked(obj)) return;
    const box = stage.getBoundingClientRect();
    if (
      hit(s, (e.clientX - box.left) / z, (e.clientY - box.top) / z)?.id !==
      obj.id
    )
      return;
    draft = obj.text;
    writing = true;
  }
  function finishWriting() {
    if (!writing) return;
    writing = false;
    if (obj && draft !== obj.text) edit({ text: draft });
  }
  function importFonts(target?: string) {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".ttf,.otf,.woff,.woff2";
    picker.multiple = !target;
    picker.onchange = () =>
      void importImages(
        Array.from(picker.files ?? []),
        undefined,
        undefined,
        target,
      );
    picker.click();
  }
  async function importImages(
    list: File[],
    x?: number,
    y?: number,
    fontTarget?: string,
  ) {
    if (list.some((f) => audioFormat.test(f.name))) {
      if (
        list.some((f) => !audioFormat.test(f.name) && !/\.json$/i.test(f.name))
      ) {
        notify("Import audio separately with its optional JSON file");
        return;
      }
      await addSounds(list, x !== undefined);
      return;
    }
    if (list.some((f) => /\.(atlas|skel)$/i.test(f.name))) {
      try {
        const assets = await importRigs(list);
        const items = assets.map((a, j) =>
          rigItem(a, (x ?? s.width / 2) + j * 24, y ?? s.height / 2),
        );
        update((d) => {
          d.assets.push(...assets);
          if (x !== undefined) d.items.push(...items);
        });
        browseSheet("");
        if (x !== undefined) select(items[0].id);
      } catch (e) {
        error(e);
      }
      return;
    }
    for (const input of list.filter((f) => /\.fnt$/i.test(f.name))) {
      try {
        const bytes = new Uint8Array(await input.arrayBuffer());
        const data = readBitmap(bytes),
          filename = data.pages[0].file;
        if (!/^[\w-]+\.png$/i.test(filename))
          throw Error("Expected a PNG page with a simple filename");
        const page = list.find((f) => f.name === filename);
        if (!page)
          throw Error(
            "Select " + input.name + " and " + filename + " together",
          );
        const id = "Orbit-" + uid(),
          dir = "fonts/" + id + "/";
        const asset = {
          id,
          name: data.fontFamily,
          path: dir + "font.fnt",
          page: dir + filename,
        };
        await registerFont(
          asset,
          bytes,
          new Uint8Array(await page.arrayBuffer()),
        );
        browseSheet("");
        if (x === undefined) update((d) => (d.fonts ??= []).push(asset));
        else await addBitmap([asset], x, y);
        list = list.filter((f) => f !== input && f !== page);
      } catch (e) {
        error(e);
        return;
      }
    }
    for (const file of list.filter((f) =>
      /\.(ttf|otf|woff2?)$/i.test(f.name),
    )) {
      try {
        const id = "Orbit-" + uid(),
          name = file.name.replace(/\.[^.]+$/, "");
        const font = {
          id,
          name,
          path: "fonts/" + id + "." + file.name.split(".").pop()!.toLowerCase(),
        };
        await registerFont(font, new Uint8Array(await file.arrayBuffer()));
        update((d) => {
          (d.fonts ??= []).push(font);
          const target = d.items.find((n) => n.id === fontTarget);
          if (target && target.text !== undefined && !target.bitmap)
            target.font = id;
        });
        if (x !== undefined) addText(id, x, y);
        else pickedAsset = id;
      } catch (e) {
        error(e);
      }
    }
    list = list.filter((f) => !/\.(ttf|otf|woff2?)$/i.test(f.name));
    const json = list.filter((f) => /\.json$/i.test(f.name));
    if (json.length) {
      try {
        const sheets = await Promise.all(json.map((f) => importSheet(f, list)));
        update((d) => d.assets.push(...sheets.map((v) => v.asset)));
        browseSheet(sheets[0].asset.id);
        list = list.filter(
          (f) => !json.includes(f) && !sheets.some((v) => v.input === f),
        );
      } catch (e) {
        error(e);
        return;
      }
    } else if (list.length) browseSheet("");
    for (const file of list) {
      try {
        if (!["image/png", "image/webp"].includes(file.type))
          throw Error("Choose a PNG or WebP image");
        const id = uid(),
          src = await readFile(file);
        await register(id, src);
        const a = {
          id,
          name: file.name,
          path: "assets/" + id + (file.type === "image/png" ? ".png" : ".webp"),
        };
        const i = sprite(
          id,
          file.name.replace(/\.[^.]+$/, ""),
          Math.round(x ?? s.width / 2),
          Math.round(y ?? s.height / 2),
        );
        update((d) => {
          d.assets.push(a);
          if (x !== undefined) d.items.push(i);
        });
        if (x !== undefined) select(i.id);
        tab = "Assets";
      } catch (e) {
        error(e);
      }
    }
  }
  function drop(e: DragEvent, scene: boolean) {
    const dt = e.dataTransfer!;
    const box = stage.getBoundingClientRect();
    const x = (e.clientX - box.left) / z,
      y = (e.clientY - box.top) / z;
    const row = dt.getData("application/x-orbit-item");
    if (!scene && row && tab === "Assets") {
      update((d) => createPrefab(d, row));
      sheetId = "";
      select(row);
      return;
    }
    const template = dt.getData("orbit-prefab");
    if (scene && template) {
      let root = "";
      update((d) => {
        root = placePrefab(d, template, x, y);
      });
      if (s.items.some((n) => n.id === root)) select(root);
      return;
    }
    const audio = s.sounds?.find((a) => a.id === dt.getData("orbit-sound"));
    if (scene && audio) {
      const region = audio.regions.find(
        (r) => r.name === dt.getData("orbit-region"),
      );
      if (region) {
        const instance = newSound(audio, region);
        update((d) => (d.audioClips ??= []).push(instance));
        selectSound(instance);
        seek(instance.start);
      }
      return;
    }
    const font = s.fonts?.find((f) => f.id === dt.getData("orbit-font"));
    if (scene && font) {
      if (font.page)
        addBitmap([font], x, y, dt.getData("orbit-char") || undefined);
      else addText(font.id, x, y);
      return;
    }
    if (scene && dt.getData("asset"))
      place(dt.getData("asset"), x, y, dt.getData("orbit-frame") || undefined);
    else
      importImages([...dt.files], scene ? x : undefined, scene ? y : undefined);
  }
  let shapeMenu = $state(false),
    shape = $state<Shape>("Rectangle");
  function startShape(x: number, y: number) {
    const i: Item = {
      ...sprite("", shape, x, y),
      shape,
      width: 160,
      height: 120,
      radius: 18,
      sides: shape === "Star" ? 5 : 6,
      filled: true,
      fill: "#65e6c1",
      fillAlpha: 1,
      stroke: "#ffffff",
      strokeWidth: shape === "Line" ? 6 : 0,
      strokeAlign: 0.5,
    };
    update((d) => d.items.push(i));
    select(i.id);
    setTool("v");
    const box = stage.getBoundingClientRect();
    drag = (m) => {
      const dx = (m.clientX - box.left) / z - x,
        dy = (m.clientY - box.top) / z - y;
      if (Math.hypot(dx, dy) < 3) return;
      if (i.shape === "Line")
        edit(
          {
            width: Math.hypot(dx, dy),
            rotation: (Math.atan2(dy, dx) * 180) / Math.PI,
            x: x + dx / 2,
            y: y + dy / 2,
          },
          i.id,
          false,
        );
      else {
        const w = Math.max(1, Math.abs(dx)),
          h =
            i.shape === "Circle" || m.shiftKey ? w : Math.max(1, Math.abs(dy));
        edit(
          {
            width: round(w),
            height: round(h),
            x: round(x + (Math.sign(dx) * w) / 2),
            y: round(y + ((dy < 0 ? -1 : 1) * h) / 2),
          },
          i.id,
          false,
        );
      }
    };
  }
  function contextPick(e: MouseEvent) {
    const rect = stage.getBoundingClientRect();
    const p = preferences.prefs;
    const child = hit(
      posed,
      (e.clientX - rect.left) / z,
      (e.clientY - rect.top) / z,
      p.skipTiles,
    );
    if (!child) {
      choose([]);
      return;
    }
    if (
      ![child, ...ancestors(s, child)].some((i) => selection.includes(i.id))
    ) {
      choose([pickTarget(posed, child, p.selectGroups && !e.altKey).id]);
      revealRevision++;
    }
  }
  let alignment = $state<Guide[]>([]);
  function pointer(e: PointerEvent) {
    if (!ready) return;
    if (run && playing && e.button === 0) {
      pressed = scriptHit(e);
      if (pressed) run.event("onPointerDown", pressed);
      return;
    }
    const { clientX: x, clientY: y } = e;
    if (hand || e.button === 1) {
      if (playing) return;
      const a = px,
        b = py;
      drag = (m) => {
        px = a + m.clientX - x;
        py = b + m.clientY - y;
      };
      return;
    }
    if (e.button !== 0 || (preview && !timelineEdit)) return;
    const box = stage.getBoundingClientRect();
    if (tool === "draw") {
      startShape((x - box.left) / z, (y - box.top) / z);
      return;
    }
    const options = preferences.prefs;
    const child = hit(
      posed,
      (x - box.left) / z,
      (y - box.top) / z,
      options.skipTiles,
    );
    if (!child || (e.shiftKey && child.tilemap)) {
      drag = marquee.start(
        e,
        stage,
        z,
        posed,
        selection,
        bounds,
        choose,
        options,
      );
      return;
    }
    const target = pickTarget(posed, child, options.selectGroups && !e.altKey);
    revealRevision++;
    if (e.ctrlKey || e.shiftKey || e.metaKey) {
      if (e.shiftKey && !e.ctrlKey && !e.metaKey)
        choose([...new Set([...selection, target.id])]);
      else pick(target.id, e);
      return;
    }
    if (
      !selection.includes(target.id) &&
      (e.altKey || !ancestors(s, target).some((i) => selection.includes(i.id)))
    )
      choose([target.id]);
    gesture(e, tool === "r" && chosen.length === 1 ? "w" : tool);
  }

  const { handles, outline, setPivot, pivotDrag, resize } =
    createTransformTools({
      get s() {
        return s;
      },
      get posed() {
        return posed;
      },
      get z() {
        return z;
      },
      set drag(value: typeof drag) {
        drag = value;
      },
      bounds,
      update,
      edit,
    });
  function gesture(e: PointerEvent, mode: string) {
    e.stopPropagation();
    if (
      e.button !== 0 ||
      !chosen.length ||
      chosen.some(blocked) ||
      (preview && !timelineEdit)
    )
      return;
    const base = s,
      origin = posed,
      items = roots(origin, selection);
    const keyed = keyPose,
      at = round(time),
      activeId = clipId,
      activeField = field;
    const ids = new Map<string, string>();
    const pivot = world(origin, items.at(-1)!.id);
    const smart =
      preferences.prefs.smart && mode !== "r" && mode !== "e"
        ? (() => {
            const excluded = new Set(
              subtree(origin, selection).map((i) => i.id),
            );
            const others = selectable(origin).filter(
              (i) => !excluded.has(i.id) && !i.tilemap,
            );
            return smartAlignment(
              bounds(origin, items.at(-1)!),
              others.map((i) => bounds(origin, i)),
            );
          })()
        : undefined;
    const box = stage.getBoundingClientRect();
    const cx = box.left + pivot.x * z,
      cy = box.top + pivot.y * z;
    const x = e.clientX - cx,
      y = e.clientY - cy;
    drag = (m) => {
      let dx = (m.clientX - e.clientX) / z,
        dy = (m.clientY - e.clientY) / z;
      alignment = [];
      if (!m.altKey && mode !== "e" && mode !== "r") {
        const p = preferences.prefs;
        const snap = (axis: "x" | "y", value: number) => {
          const guide =
            p.guides && p.snapGuides
              ? slots[activeScene].guides.nearest(axis, value, 6 / z)
              : undefined;
          if (guide !== undefined) return guide;
          const match = smart?.(axis, value - pivot[axis], 5 / z);
          if (match) {
            alignment.push({ axis, value: match.value });
            return value + match.adjust;
          }
          return p.snap ? preferences.round(value, axis) : value;
        };
        dx = snap("x", pivot.x + dx) - pivot.x;
        dy = snap("y", pivot.y + dy) - pivot.y;
      }
      const a = m.clientX - cx,
        b = m.clientY - cy;
      const angle = (Math.atan2(b * x - a * y, a * x + b * y) * 180) / Math.PI;
      const scale = Math.max(
        0.01,
        Math.hypot(a, b) / Math.max(1, Math.hypot(x, y)),
      );
      const focus: { field: Field; id: string } = {
        field: activeField,
        id: activeId,
      };
      let changed = false;
      const apply = (d: Scene) => {
        for (const item of items) {
          const w = world(origin, item.id);
          if (mode === "e" || mode === "r") {
            const frame = { x: pivot.x, y: pivot.y, scale: 1, rotation: 0 };
            Object.assign(
              w,
              compose(
                {
                  ...frame,
                  rotation:
                    mode === "e"
                      ? m.shiftKey
                        ? Math.round(angle / preferences.prefs.angle) *
                          preferences.prefs.angle
                        : angle
                      : 0,
                  scale: mode === "r" ? scale : 1,
                },
                local(frame, w),
              ),
            );
          } else {
            if (mode !== "y") w.x += dx;
            if (mode !== "x") w.y += dy;
          }
          const pose = local(world(origin, item.parent), w);
          if (keyed) {
            for (const f of ["x", "y", "rotation", "scale"] as const) {
              if (Math.abs(item[f] - pose[f]) < 1e-6) continue;
              const token = item.id + ":" + f;
              if (!ids.has(token)) ids.set(token, uid());
              const id = setPoseKey(
                d,
                item.id,
                f,
                at,
                round(pose[f]),
                autoKey,
                ids.get(token)!,
              );
              if (!id) continue;
              changed = true;
              if (item.id === selected && (!focus.id || activeField === f))
                Object.assign(focus, { id, field: f });
            }
            continue;
          }
          Object.assign(
            d.items.find((i) => i.id === item.id)!,
            {
              x: round(pose.x),
              y: round(pose.y),
              scale: round(pose.scale),
              rotation: round(pose.rotation),
              stretchX: pose.stretchX,
              stretchY: pose.stretchY,
              skewX: pose.skewX,
            },
          );
        }
      };
      if (!keyed) {
        update(apply, s === base);
        return;
      }
      const next = structuredClone(base);
      apply(next);
      if (!changed && s === base) {
        if (!autoKey && Math.hypot(dx, dy) > 3)
          notify("Add a key at this time or enable Auto Key");
        return;
      }
      try {
        commitScene(next, s === base);
      } catch (e) {
        error(e);
        return;
      }
      seek(at);
      field = focus.field;
      clipId = focus.id;
    };
  }
  async function testAction(index: number, name: string) {
    const target = selected;
    if (compiling) return;
    if (!run || !playing) await toggle(true);
    if (run && playing && selected === target)
      run.event("action", target, JSON.stringify([index, name]));
  }
  async function toggle(forever = continuous) {
    if (compiling) return;
    if (!forever && run) stop();
    if (solo) stop();
    if (!end && !forever) {
      tab = "Timeline";
      notify("Add a keyframe after 0s");
      return;
    }
    if (playing && continuous === forever) {
      run?.pause();
      mixer.stop();
      playing = false;
      return;
    }
    if (forever && usesModule(s, "physics").length) {
      compiling = true;
      const original = s;
      try {
        await runtimePlugins.load("physics");
        if (original !== s) return;
      } catch (e) {
        error(e);
        return;
      } finally {
        compiling = false;
      }
    }
    if (
      forever &&
      !run &&
      s.items.some((i) => i.components?.some((b) => b.enabled))
    ) {
      stop();
      if (!trusted) {
        if (
          !(await ask({
            title: "Run project scripts?",
            message: "Only run TypeScript from a project you trust.",
            detail:
              "Scripts will run in an isolated worker until you stop playback.",
            action: "Trust and run",
          }))
        )
          return;
        trusted = true;
      }
      compiling = true;
      const version = generation;
      const failed = (reason: string) => {
        if (version !== generation) return;
        stop();
        logLine(reason);
        notify(reason.slice(0, 120));
        tab = "Console";
      };
      try {
        const build = await prepare(
          s,
          sources,
          (await import("../scripting/ide")).inspect,
        );
        if (version !== generation) return;
        run = runScripts(audioBank, s, build, () => time, logLine, failed);
        if (tab === "Scripts") tab = "Console";
        logLine("Run · " + s.name);
      } catch (e) {
        failed(String(e));
        return;
      } finally {
        if (version === generation) compiling = false;
      }
    }
    if (time >= end && (!forever || (!continuous && !playing))) time = 0;
    mixer.play(s, audioBank, time).catch(error);
    continuous = forever;
    clipId = "";
    preview = true;
    playing = true;
  }
  const key = createShortcuts(
    () => ({
      fileMenu,
      opening,
      ready,
      saving,
      drawingPath: tool === "path",
      question: !!question,
      modal:
        packagesOpen ||
        !!(
          audioDraft ||
          creating ||
          editingCue ||
          question ||
          tiles.creating ||
          packOpen
        ),
      playing,
      run,
    }),
    {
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
      selectAll,
      frameAll,
      focusSelected,
      toggle,
      removeAsset,
      remove,
      select,
      closeShapeMenu: () => {
        shapeMenu = false;
      },
    },
  );
  const props = [
    "x",
    "y",
    "scale",
    "rotation",
    "anchorX",
    "anchorY",
    "alpha",
  ] as const;
  const labels = [
    "X",
    "Y",
    "Scale",
    "Angle °",
    "Anchor X",
    "Anchor Y",
    "Alpha",
  ];
  function number(k: (typeof props)[number] | Field, n: number) {
    if (k === "fontSize") return Math.min(512, Math.max(1, n));
    if (["width", "height"].includes(k)) return Math.max(1, n);
    if (["strokeWidth", "radius"].includes(k)) return Math.max(0, n);
    return [
      "anchorX",
      "anchorY",
      "alpha",
      "fillAlpha",
      "ropeStart",
      "ropeEnd",
      "ropeProgress",
    ].includes(k)
      ? Math.min(1, Math.max(0, n))
      : k === "scale"
        ? signedScale(n, 0.01)
        : n;
  }
  return {
    prefabAction(action: "apply" | "revert" | "unpack") {
      update((d) => editPrefab(d, selected, action));
    },
    services,
    get soundId() {
      return soundId;
    },
    selectSound,
    soundLabel,
    inspectSound,
    get audioDraft() {
      return audioDraft;
    },
    set audioDraft(value) {
      audioDraft = value;
    },
    get audioDrag() {
      return audioDrag;
    },
    set audioDrag(value) {
      audioDrag = value;
    },
    get suppressSoundClick() {
      return suppressSoundClick;
    },
    set suppressSoundClick(value) {
      suppressSoundClick = value;
    },
    soundDialog,
    saveSound,
    moveSound,
    get s() {
      return s;
    },
    get selected() {
      return selected;
    },
    resetProject,
    duplicateScene,
    get dirty() {
      return dirty;
    },
    get ready() {
      return ready;
    },
    get clipId() {
      return clipId;
    },
    set clipId(value) {
      clipId = value;
    },
    get time() {
      return time;
    },
    get playing() {
      return playing;
    },
    set playing(value) {
      playing = value;
    },
    get preview() {
      return preview;
    },
    get activeSound() {
      return activeSound;
    },
    get stage() {
      return stage;
    },
    set stage(value) {
      stage = value;
    },
    get host() {
      return host;
    },
    set host(value) {
      host = value;
    },
    get files() {
      return files;
    },
    set files(value) {
      files = value;
    },
    get project() {
      return project;
    },
    set project(value) {
      project = value;
    },
    preferences,
    marquee,
    zoomAt,
    frameAll,
    selectAll,
    copySelection,
    pasteSelection,
    get frame() {
      return frame;
    },
    get vw() {
      return vw;
    },
    set vw(value) {
      vw = value;
    },
    get vh() {
      return vh;
    },
    set vh(value) {
      vh = value;
    },
    get zoom() {
      return zoom;
    },
    set zoom(value) {
      zoom = value;
    },
    get px() {
      return playing && !solo ? 0 : px;
    },
    get py() {
      return playing && !solo ? 0 : py;
    },
    get grid() {
      return preferences.prefs.grid;
    },
    set grid(value) {
      preferences.prefs.grid = value;
    },
    get hand() {
      return hand;
    },
    set hand(value) {
      hand = value;
    },
    get panel() {
      return panel;
    },
    set panel(value) {
      panel = value;
    },
    get tab() {
      return tab;
    },
    set tab(value) {
      tab = value;
    },
    get message() {
      return message;
    },
    get past() {
      return past;
    },
    get future() {
      return future;
    },
    get drag() {
      return drag;
    },
    set drag(value) {
      if (!value) alignment = [];
      drag = value;
    },
    fit,
    get continuous() {
      return continuous;
    },
    get debugRig() {
      return debugRig;
    },
    set debugRig(value) {
      debugRig = value;
    },
    get solo() {
      return solo;
    },
    set solo(value) {
      solo = value;
    },
    get soloTime() {
      return soloTime;
    },
    set soloTime(value) {
      soloTime = value;
    },
    get obj() {
      return obj;
    },
    get scrubbingClip() {
      return scrubbingClip;
    },
    set scrubbingClip(value) {
      scrubbingClip = value;
    },
    get soloSettings() {
      return soloSettings;
    },
    previewClip,
    get sources() {
      return sources;
    },
    get scriptTabs() {
      return scriptTabs;
    },
    closeScript,
    get editingScript() {
      return editingScript;
    },
    get scriptStatus() {
      return scriptStatus;
    },
    set scriptStatus(value: string) {
      scriptStatus = value;
    },
    get scriptFile() {
      return scriptFile;
    },
    set scriptFile(value) {
      scriptFile = value;
    },
    get registry() {
      return registry;
    },
    get schemas() {
      return schemas;
    },
    get logs() {
      return logs;
    },
    set logs(value) {
      logs = value;
    },
    get compiling() {
      return compiling;
    },
    get run() {
      return run;
    },
    storeFields,
    showScript,
    get directories() {
      return directories;
    },
    set directories(value: string[]) {
      directories = value;
    },
    retirePath,
    setPaths,
    reviseScript,
    changeScript,
    componentChange,

    scriptHit,
    hover,
    scriptUp,
    get folder() {
      return folder;
    },
    get saving() {
      return saving;
    },
    get folderInput() {
      return folderInput;
    },
    set folderInput(value) {
      folderInput = value;
    },
    get fileMenu() {
      return fileMenu;
    },
    set fileMenu(value) {
      fileMenu = value;
    },
    replaceProject,
    chooseFolder,
    importDirectory,
    saveFolder,
    exportDeveloperProject,
    buildWeb,
    openPreview,
    saveCurrent,
    stop,
    select,
    get slots() {
      return slots;
    },
    get activeScene() {
      return activeScene;
    },
    get opening() {
      return opening;
    },
    get packagesOpen() {
      return packagesOpen;
    },
    set packagesOpen(v) {
      packagesOpen = v;
    },
    get packageRows() {
      return packageRows;
    },
    toggleModule,
    get workspaces() {
      return workspaces;
    },
    activate,
    addScene,
    deleteScene,
    saveProject,
    get z() {
      return z;
    },
    get end() {
      return end;
    },
    get autoKey() {
      return autoKey;
    },
    set autoKey(value) {
      autoKey = value;
    },
    tiles,
    get nativeClipboard() {
      return nativeClipboard;
    },
    set nativeClipboard(v) {
      nativeClipboard = v;
    },
    openTiles,
    paintCells,
    get tileRegions() {
      return tileRegions;
    },
    get tileFrame() {
      return (
        tileRegions.find((f) => f.name === tiles.frame)?.name ??
        tileRegions[0]?.name
      );
    },
    addTileLayer() {
      if (!obj?.tilemap || blocked(obj)) return;
      const source = obj;
      const id = uid();
      update((d) => {
        const layer = structuredClone(d.items.find((i) => i.id === source.id)!);
        layer.id = id;
        layer.name =
          "Tile layer " + (d.items.filter((i) => i.tilemap).length + 1);
        delete layer.prefab;
        delete layer.components;
        setCamera(layer);
        delete layer.motion;
        delete layer.keyed;
        layer.tilemap!.cells.fill(null);
        delete layer.tilemap!.collisions;
        layer.visible = true;
        d.items.splice(
          d.items.findIndex((i) => i.id === source.id) + 1,
          0,
          layer,
        );
      });
      if (s.items.some((i) => i.id === id)) {
        select(id);
        openTiles();
      }
    },
    addTilemap(
      assetId: string,
      name: string,
      dimensions: Omit<import("@orbit/core").Tilemap, "cells">,
    ) {
      const asset = s.assets.find((a) => a.id === assetId && !a.spine);
      if (!asset) return;
      const item = createTilemap(s, asset);
      item.name = name.trim();
      item.tilemap = {
        ...dimensions,
        cells: Array(dimensions.columns * dimensions.rows).fill(null),
      };
      update((d) => d.items.push(item));
      if (!s.items.some((i) => i.id === item.id)) return;
      tiles.collision = false;
      tiles.creating = false;
      tiles.tool = "Brush";
      layerPanel = false;
      select(item.id);
      tiles.frame = "";
      openTiles();
    },
    createCamera() {
      update((d) => addCamera(d));
      select(s.activeCamera);
    },
    get cameraScene() {
      return posed;
    },
    get timelineEdit() {
      return timelineEdit;
    },
    get field() {
      return field;
    },
    set field(value) {
      field = value;
    },
    get length() {
      return length;
    },
    set length(value) {
      length = value;
    },
    get span() {
      return span;
    },
    get fields() {
      return fields;
    },
    get tracks() {
      return tracks;
    },
    get current() {
      return current;
    },
    get frameTimes() {
      return frameTimes;
    },
    get step() {
      return step;
    },
    seek,
    focusKey,
    value,
    insert,
    property,
    modify,
    deleteKey,
    slide,
    atPointer,
    scrub,
    update,
    undo,
    edit,
    get selection() {
      return selection;
    },
    get revealRevision() {
      return revealRevision;
    },
    get collapsed() {
      return collapsed;
    },
    set collapsed(value) {
      collapsed = value;
    },
    get layerPanel() {
      return layerPanel;
    },
    set layerPanel(value) {
      layerPanel = value;
    },
    get tool() {
      return tool;
    },
    get snap() {
      return preferences.prefs.snap;
    },
    set snap(value) {
      preferences.prefs.snap = value;
    },
    get rows() {
      return rows;
    },
    get chosen() {
      return chosen;
    },
    get keyPose() {
      return keyPose;
    },
    get outlines() {
      return outlines;
    },
    pick,
    blocked,
    addEmitter,
    createGroup,
    get question() {
      return question;
    },
    ask,
    dissolve,
    duplicate,
    remove,
    get moving() {
      return moving;
    },
    set moving(value) {
      moving = value;
    },
    get inside() {
      return inside;
    },
    get slot() {
      return slot;
    },
    set slot(value) {
      slot = value;
    },
    order,
    locateSlot,
    endMove,
    dropRow,
    layerAction,
    setTool,
    focusSelected,
    align,
    distribute,
    removeAsset,
    get resource() {
      return resource;
    },
    get pickedAsset() {
      return pickedAsset;
    },
    set pickedAsset(value) {
      pickedAsset = value;
    },
    get sheetId() {
      return sheetId;
    },
    get search() {
      return search;
    },
    set search(value) {
      search = value;
    },
    get sheetName() {
      return sheetName;
    },
    set sheetName(value) {
      sheetName = value;
    },
    get packing() {
      return packing;
    },
    get packOpen() {
      return packOpen;
    },
    set packOpen(value) {
      packOpen = value;
    },
    get picked() {
      return picked;
    },
    set picked(value) {
      picked = value;
    },
    get soundSheet() {
      return soundSheet;
    },
    get bitmap() {
      return bitmap;
    },
    get sheet() {
      return sheet;
    },
    get sourceAsset() {
      return sourceAsset;
    },
    get region() {
      return region;
    },
    get selectedFrames() {
      return selectedFrames;
    },
    set selectedFrames(value) {
      selectedFrames = value;
    },
    get creating() {
      return creating;
    },
    set creating(value) {
      creating = value;
    },
    get sequenceName() {
      return sequenceName;
    },
    set sequenceName(value) {
      sequenceName = value;
    },
    get adding() {
      return adding;
    },
    set adding(value) {
      adding = value;
    },
    get cue() {
      return cue;
    },
    get draftCue() {
      return draftCue;
    },
    get editingCue() {
      return editingCue;
    },
    set editingCue(value) {
      editingCue = value;
    },
    get live() {
      return live;
    },
    get visibleFrames() {
      return visibleFrames;
    },
    pickFrame,
    createSequence,
    spawn,
    settings,
    reorder,
    get cueLabels() {
      return cueLabels;
    },
    get channel() {
      return channel;
    },
    get draftState() {
      return draftState;
    },
    get conflict() {
      return conflict;
    },
    editCue,
    writeCue,
    duplicateCue,
    get movingCue() {
      return movingCue;
    },
    set movingCue(value) {
      movingCue = value;
    },
    get skipClick() {
      return skipClick;
    },
    set skipClick(value) {
      skipClick = value;
    },
    dragCue,
    dropCue,
    get fxRows() {
      return fxRows;
    },
    get fxBlocks() {
      return fxBlocks;
    },
    browseSheet,
    packStart,
    createAtlas,
    settingsFromAsset,
    changeAsset,
    get writing() {
      return writing;
    },
    set writing(value) {
      writing = value;
    },
    get draft() {
      return draft;
    },
    set draft(value) {
      draft = value;
    },
    addRope() {
      const motion = newMotion();
      motion.points.push({ x: 360, y: 0 });
      const item = {
        ...sprite("", "Mesh Rope", s.width / 2 - 180, s.height / 2),
        motion,
        rope: defaultRope(),
        ropeStart: 0,
        ropeEnd: 1,
        ropeProgress: 0,
      };
      update((d) => d.items.push(item));
      select(item.id);
      setTool("path");
    },
    addText,
    addBitmapText,
    startWriting,
    finishWriting,
    renameAsset(id: string, alias: string) {
      if (
        assetManifest(s).some(
          (row) => row.alias === alias.trim() && row.id !== id,
        )
      ) {
        notify("Alias already in use");
        return;
      }
      update((d) => {
        const entry = [
          ...d.assets,
          ...(d.fonts ?? []),
          ...(d.sounds ?? []),
        ].find((a) => a.id === id);
        if (entry) entry.alias = alias.trim() || undefined;
      });
    },
    importFonts,
    importImages,
    drop,
    get shapeMenu() {
      return shapeMenu;
    },
    set shapeMenu(value) {
      shapeMenu = value;
    },
    get shape() {
      return shape;
    },
    set shape(value) {
      shape = value;
    },
    contextPick,
    get alignment() {
      return alignment;
    },
    pointer,
    get handles() {
      return handles;
    },
    setPivot,
    pivotDrag,
    resize,
    gesture,
    toggle,
    testAction,
    key,
    get props() {
      return props;
    },
    get labels() {
      return labels;
    },
    signedScale,
  };
}
