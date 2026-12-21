<script lang="ts">
  import {
    poseAt,
    setPoseKey,
    curve,
    eases,
    names,
    readTrack,
    writeTrack,
    sample,
    round,
    type Frame,
  } from "./keyframes";
  import { pack, importSheet, exportSheet, thumbnail } from "./atlas";
  import { onMount } from "svelte";
  import {
    Magnet,
    FolderPlus,
    Scaling,
    Group,
    Ungroup,
    Crosshair,
    LetterText,
    Type,
    Shapes,
    Orbit,
    FolderOpen,
    Save,
    Download,
    Undo2,
    Redo2,
    Bone,
    Play,
    Infinity as Infinite,
    Pause,
    Square,
    MousePointer2,
    Hand,
    ImagePlus,
    Grid2X2,
    Maximize,
    Eye,
    EyeOff,
    Lock,
    LockOpen,
    Layers,
    Image as Picture,
    Plus,
    Trash2,
    Copy,
    Film,
    Folder,
    ChevronDown,
    ChevronUp,
    SlidersHorizontal,
    Move,
    FilePlus2,
    ZoomIn,
    ZoomOut,
    RotateCcw,
  } from "lucide-svelte";
  import { blank, demo, sprite, uid } from "./demo";
  import {
    matrix,
    world,
    local,
    compose,
    ancestors,
    roots,
    subtree,
    paste,
    group,
    ungroup,
    reparent,
  } from "./scene";
  import { readBitmap } from "@orbit/runtime";
  import {
    check,
    tree,
    channels,
    shapes,
    type Shape,
    type Scene,
    type Item,
    type Field,
    type FontAsset,
  } from "@orbit/core";
  import {
    app,
    sources as imagesById,
    refresh,
    render,
    registerFont,
    glyphs,
    fontPreview,
    exportFont,
    register,
    hit,
    bounds,
    download,
    readFile,
    openProject,
    prune,
  } from "./editor";

  import { AudioPlayer } from "@orbit/runtime";
  import {
    audioFormat,
    clipLength,
    type SoundClip,
    type SoundAsset,
  } from "@orbit/core";
  import { audioBank, importAudio } from "./editor";
  import SoundClipModal from "./SoundClipModal.svelte";
  import Waveform from "./Waveform.svelte";
  import {
    Volume2,
    VolumeX,
    FlipHorizontal2,
    FlipVertical2,
  } from "lucide-svelte";
  const mixer = new AudioPlayer();
  import SoundFields from "./SoundFields.svelte";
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
    grid = $state.raw(false),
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
  import { importRigs, rigItem } from "./editor";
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
  import ScriptPanel from "./ScriptPanel.svelte";
  import { type Sources, type FieldSpec, type Binding } from "./scripts/model";
  import { prepare, runScripts } from "./scripts/play";
  import { FileCode2 } from "lucide-svelte";
  let sources = $state.raw<Sources>({});
  let scriptFile = $state("Button.ts");
  let schemas = $state.raw<Record<string, FieldSpec[]>>({});
  let logs = $state.raw<string[]>([]);
  let trusted = true;
  let compiling = $state(false);
  let run = $state.raw<ReturnType<typeof runScripts>>();
  let generation = 0;
  let hovering = "",
    pressed = "";
  function logLine(line: string) {
    logs = [line, ...logs.slice(0, 49)];
  }
  function storeFields(name: string, fields: FieldSpec[]) {
    schemas = { ...schemas, [name]: fields };
  }
  function showScript(name: string) {
    stop();
    scriptFile = name;
    tab = "Scripts";
  }
  function changeScript(name: string, code: string) {
    stop();
    const next = { ...schemas };
    delete next[name];
    schemas = next;
    sources = { ...sources, [name]: code };
  }
  $effect(() => {
    const list = obj?.components ?? [];
    const docs = sources;
    for (const name of new Set(list.map((b) => b.script))) {
      if (
        !Object.hasOwn(docs, name) ||
        schemas[name] ||
        (tab === "Scripts" && name === scriptFile)
      )
        continue;
      import("./scripts/ide")
        .then((ide) => ide.inspect(name, docs[name]))
        .then((result) => {
          if (docs === sources) storeFields(name, result.fields);
        })
        .catch(error);
    }
  });
  function componentChange(index: number, change: (binding: Binding) => void) {
    update((d) =>
      change(d.items.find((i) => i.id === selected)!.components![index]),
    );
  }
  function bindReference(e: DragEvent, index: number, spec: FieldSpec) {
    e.preventDefault();
    const dt = e.dataTransfer;
    if (!dt) return;
    const target = dt.getData("application/x-orbit-item");
    const audio = s.sounds?.find((a) => a.id === dt.getData("orbit-sound"));
    const cue = audio?.regions.find(
      (r) => r.name === dt.getData("orbit-region"),
    );
    if (
      spec.kind === "Spine" &&
      s.items.some(
        (i) =>
          i.id === target && s.assets.some((a) => a.id === i.asset && a.spine),
      )
    )
      componentChange(index, (b) => (b.values[spec.name] = target));
    else if (spec.kind === "AudioClip" && audio && cue)
      componentChange(
        index,
        (b) => (b.values[spec.name] = audio.id + "/" + cue.name),
      );
    else
      notify(
        spec.kind === "Spine"
          ? "Drop a Spine object from Hierarchy"
          : "Drop a sound or audio sprite cue",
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
  import { loadFolderFiles } from "@orbit/core";
  import { projectFiles, readProjectFiles } from "./editor";
  import {
    folderPicker,
    openFolder,
    writeFolder,
    type Folder as ProjectFolder,
  } from "./project-folder";
  let folder = $state.raw<ProjectFolder>();
  let saving = $state(false);
  let folderInput: HTMLInputElement;
  let fileMenu: HTMLDetailsElement;
  function folderError(e: unknown) {
    if (e instanceof DOMException && e.name === "AbortError") return;
    if (e instanceof DOMException && e.name === "NotFoundError")
      notify(
        "Project file missing. Choose the folder containing project.json.",
      );
    else error(e);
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
      if (self.MonacoEnvironment) (await import("./scripts/ide")).resetModels();
      sources = loaded.scripts;
      scriptFile = Object.keys(sources)[0] ?? "";
      schemas = {};
      logs = [];
      trusted = false;
      folder = next;
      activate(loaded.scenes.map(workspace), loaded.active);
      message = "";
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
            if (!file) throw Error("Missing " + path);
            return new Uint8Array(await file.arrayBuffer());
          },
          Array.from(paths.keys()).filter((k) =>
            /^scripts\/[A-Za-z_]\w*\.ts$/.test(k),
          ),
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
      const files = projectFiles(
        workspaces.map((w) => w.doc),
        activeScene,
        sources,
        true,
      );
      const written = await writeFolder(dest, files);
      folder = dest;
      notify(written ? "Saved to " + dest.handle.name : "Already saved");
    } catch (e) {
      folderError(e);
    } finally {
      saving = false;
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
  function select(id = "") {
    soundId = "";
    adding = false;
    selection = id ? [id] : [];
    field = "x";
    selected = id;
    clipId = "";
    stop();
  }
  function walkScene(asset: Scene["assets"][number]) {
    const actor = rigItem(asset, 200, 360);
    actor.scale = 380 / asset.spine!.height;
    actor.playback.name = "walk";
    actor.playback.loop = true;
    const doc = blank();
    doc.name = "Spine Boy Walk";
    doc.assets.push(asset);
    doc.items.push(actor);
    doc.clips.push({
      id: uid(),
      target: actor.id,
      field: "x",
      start: 0,
      duration: 3,
      to: 1080,
      ease: "none",
    });
    check(doc);
    return doc;
  }
  function workspace(doc: Scene) {
    return {
      doc,
      past: [] as Scene[],
      future: [] as Scene[],
      length: 3,
      tab: "Assets",
      selected: doc.items.at(-1)?.id ?? "",
    };
  }
  let slots = $state.raw([workspace(blank())]);
  let activeScene = $state(0);
  let opening = $state(false);
  const workspaces = $derived(
    slots.map((slot, i) =>
      i === activeScene
        ? { doc: s, past, future, length, tab, selected }
        : slot,
    ),
  );
  function activate(next: ReturnType<typeof workspace>[], index: number) {
    const current = next[index];
    slots = next;
    activeScene = index;
    autoKey = false;
    selectedFrames = [];
    adding = false;
    pickedAsset = "";
    sheetId = "";
    search = "";
    clipboard = undefined;
    collapsed = [];
    layerPanel = false;
    debugRig = "";
    drag = undefined;
    s = current.doc;
    fit();
    select(current.selected);
    past = current.past;
    future = current.future;
    length = current.length;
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
      );
    } catch (e) {
      error(e);
    }
  }
  onMount(() => {
    let frame = 0,
      last = 0;
    function loop(now: number) {
      if (playing && solo && live && obj?.playback) {
        soloTime += (now - last) / 1000;
        if (!obj.playback.loop && soloTime >= live.end) {
          soloTime = live.end;
          playing = false;
        }
      } else if (playing) {
        run?.tick(Math.min(0.1, (now - last) / 1000));
        time += (now - last) / 1000;
        if (!continuous && time >= end) {
          time = end;
          mixer.stop();
          playing = false;
        }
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
      });
      host.append(app.canvas);
      const data = demo();
      for (const [id, src] of data.images) await register(id, src);
      data.s.fonts = await paintFonts();
      const initial = [workspace(data.s)];
      let warning = "";
      try {
        const data = await loadFolderFiles(async (path) => {
          const response = await fetch(
            import.meta.env.BASE_URL + "examples/SpinePlayground/" + path,
            { cache: "no-cache" },
          );
          if (!response.ok) throw Error("Missing " + path);
          return new Uint8Array(await response.arrayBuffer());
        });
        const starter = await readProjectFiles(data);
        sources = starter.scripts;
        scriptFile = Object.keys(sources)[0] ?? "";
        const actor = starter.scenes[0].assets.find((a) => a.spine);
        if (actor)
          initial.push({ ...workspace(walkScene(actor)), tab: "Timeline" });
        initial.push(...starter.scenes.map(workspace));
      } catch (e) {
        warning = String(e);
      }
      activate(initial, 0);
      ready = true;
      message = warning;
      loop(performance.now());
    }
    init().catch((e) => (message = "Renderer: " + String(e)));
    return () => {
      mixer.stop();
      cancelAnimationFrame(frame);
    };
  });
  const z = $derived(
    Math.max(0.01, Math.min((vw - 70) / s.width, (vh - 70) / s.height)) * zoom,
  );
  const end = $derived(duration(s));
  let autoKey = $state(false);
  const timelineEdit = $derived(tab === "Timeline" && !playing && !solo);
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
              [...d.assets, ...(d.sounds ?? [])].map((a) => a.id),
            ),
        ),
      );
    }
  });
  $effect(() => {
    if (ready && s)
      render(
        time,
        solo ? selected : undefined,
        soloTime,
        run?.poses,
        run?.actions,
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
    check(next);
    if (record) {
      past = [...past.slice(-49), s];
      future = [];
    }
    stop();
    s = next;
  }
  function undo(redo = false) {
    const from = redo ? future : past;
    if (!from.length) return;
    const next = from[from.length - 1];
    if (redo) {
      past = [...past, s];
      future = future.slice(0, -1);
    } else {
      future = [...future, s];
      past = past.slice(0, -1);
    }
    s = next;
    if (soundId && s.audioClips?.some((c) => c.id === soundId)) {
      seek(time);
      return;
    }
    select(s.items.find((i) => i.id === selected)?.id);
  }
  function edit(values: Partial<Item>, id = selected, record = true) {
    update(
      (d) =>
        Object.assign(
          d.items.find((i) => i.id === id)!,
          values,
        ),
      record,
    );
  }
  let selection = $state.raw<string[]>([]);
  let collapsed = $state.raw<string[]>([]);
  let layerPanel = $state(false);
  let tool = $state("v");
  let snap = $state(false);
  let clipboard: { scene: Scene; ids: string[] } | undefined;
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
      .map(outline),
  );
  function choose(ids: string[]) {
    const at = time;
    select(ids.at(-1));
    selection = ids;
    if (tab === "Timeline") seek(at);
  }
  function pick(id: string, e: MouseEvent) {
    choose(
      e.ctrlKey || e.shiftKey || e.metaKey
        ? selection.includes(id)
          ? selection.filter((n) => n !== id)
          : [...selection, id]
        : [id],
    );
  }
  function blocked(i: Item) {
    return [i, ...ancestors(s, i)].some((a) => a.locked);
  }
  function createGroup(empty = false) {
    const id = uid();
    if (!empty && (!chosen.length || chosen.some(blocked))) return;
    update((d) => group(d, empty ? [] : selection, id));
    if (s.items.some((i) => i.id === id)) select(id);
    layerPanel = false;
  }
  import AnimationPanel from "./AnimationPanel.svelte";
  import {
    playback,
    sequenceAt,
    duration,
    type Playback,
    type Cue,
  } from "@orbit/core";
  import Modal from "./Modal.svelte";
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
  function copySelection() {
    if (chosen.length) clipboard = { scene: s, ids: selection };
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
    if (chosen.length) pasteSelection({ scene: s, ids: selection });
  }
  function remove() {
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
    const b = bounds(s, obj),
      fitScale = z / zoom;
    zoom = Math.max(
      0.1,
      Math.min(
        6,
        (Math.min(vw / Math.max(1, b.width), vh / Math.max(1, b.height)) *
          0.65) /
          fitScale,
      ),
    );
    px = (s.width / 2 - b.x) * z;
    py = (s.height / 2 - b.y) * z;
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
  let pickedAsset = $state("");
  let sheetId = $state(""),
    search = $state(""),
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
    if (e.shiftKey && anchorFrame) {
      const a = visibleFrames.findIndex((f) => f.name === anchorFrame),
        b = visibleFrames.findIndex((f) => f.name === name);
      selectedFrames =
        a < 0
          ? [name]
          : visibleFrames
              .slice(Math.min(a, b), Math.max(a, b) + 1)
              .map((f) => f.name);
    } else if (e.ctrlKey || e.shiftKey || e.metaKey || adding) {
      selectedFrames = selectedFrames.includes(name)
        ? selectedFrames.filter((n) => n !== name)
        : [...selectedFrames, name];
      anchorFrame = name;
    } else {
      selectedFrames = [name];
      anchorFrame = name;
    }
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
  import { modes, playbackMode } from "@orbit/core";
  const cueLabels = {
    name: "Animation",
    frame: "Frame",
    skin: "Skin",
    speed: "Speed",
  };
  type Channel = keyof typeof cueLabels;
  const channelsFX = Object.keys(cueLabels) as Channel[];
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
  let movingCue = $state.raw<{ key: Channel; c: Cue; t: number } | undefined>();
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
    if (audioDrag) {
      suppressSoundClick = true;
      saveSound(audioDrag);
      audioDrag = undefined;
    }
    drag = undefined;
    if (!movingCue) return;
    const { key, c, t } = movingCue;
    movingCue = undefined;
    skipClick = true;
    if (t !== c.time) writeCue(key, c, { ...c, time: t });
  }
  const fxRows = $derived(
    channelsFX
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
            pos:
              movingCue?.key === k && movingCue.c === c ? movingCue.t : c.time,
          })),
      })),
  );
  const fxBlocks = $derived.by(() => {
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
  });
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
  let fontBusy = $state(false);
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
  async function paintFonts() {
    const assets: FontAsset[] = [];
    for (const style of ["Display", "Compact"]) {
      const id = "paint-slot-" + style.toLowerCase();
      const font = {
        id,
        name: "Paint Slot " + style,
        path: "fonts/" + id + ".fnt",
        page: "fonts/" + id + ".png",
      };
      if (!s.fonts?.some((n) => n.id === id)) {
        const bytes = async (path: string) => {
          const response = await fetch(import.meta.env.BASE_URL + path);
          if (!response.ok) throw Error("Missing " + path);
          return new Uint8Array(await response.arrayBuffer());
        };
        await registerFont(
          font,
          await bytes(font.path),
          await bytes(font.page),
        );
      }
      assets.push(font);
    }
    return assets;
  }
  async function paintSlot() {
    fontBusy = true;
    try {
      browseSheet("");
      await addBitmap(await paintFonts());
    } catch (e) {
      error(e);
    } finally {
      fontBusy = false;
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
  async function importImages(list: File[], x?: number, y?: number) {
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
        update((d) => (d.fonts ??= []).push(font));
        addText(id, x, y);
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
      importImages(
        [...dt.files],
        scene ? Math.max(0, Math.min(s.width, x)) : undefined,
        Math.max(0, Math.min(s.height, y)),
      );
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
  function pointer(e: PointerEvent) {
    if (!ready) return;
    if (run && playing && e.button === 0) {
      pressed = scriptHit(e);
      if (pressed) run.event("onPointerDown", pressed);
      return;
    }
    const { clientX: x, clientY: y } = e;
    if (hand || e.button === 1) {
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
    const target = hit(posed, (x - box.left) / z, (y - box.top) / z);
    if (e.ctrlKey || e.shiftKey || e.metaKey) {
      if (target) pick(target.id, e);
      return;
    }
    if (!target) {
      choose([]);
      return;
    }
    if (
      !selection.includes(target.id) &&
      !ancestors(s, target).some((i) => selection.includes(i.id))
    )
      choose([target.id]);
    gesture(e, tool === "r" && chosen.length === 1 ? "w" : tool);
  }
  const handles = [
    { x: -1, y: -1, dir: "nw" },
    { x: 0, y: -1, dir: "n" },
    { x: 1, y: -1, dir: "ne" },
    { x: 1, y: 0, dir: "e" },
    { x: 1, y: 1, dir: "se" },
    { x: 0, y: 1, dir: "s" },
    { x: -1, y: 1, dir: "sw" },
    { x: -1, y: 0, dir: "w" },
  ];
  function outline(i: Item) {
    const w = world(posed, i.id),
      m = matrix(w),
      box = bounds(posed, i, true);
    const start = m.apply({ x: box.left, y: box.top });
    const sx = Math.hypot(m.a, m.b) || 1,
      sy = Math.hypot(m.c, m.d) || 1;
    return {
      i,
      w,
      box,
      left: start.x,
      anchor: m.apply({ x: 0, y: 0 }),
      top: start.y,
      width: box.width * sx,
      height: box.height * sy,
      css:
        "matrix(" +
        [m.a / sx, m.b / sx, m.c / sy, m.d / sy, 0, 0].join(",") +
        ")",
    };
  }
  function setPivot(i: Item, x: number, y: number, origin = s) {
    const fixed = matrix(i).apply({ x, y });
    update((d) => {
      const n = d.items.find((a) => a.id === i.id)!;
      Object.assign(n, {
        pivotX: round(x),
        pivotY: round(y),
        x: round(fixed.x),
        y: round(fixed.y),
      });
      for (const c of d.clips)
        if (c.target === i.id && (c.field === "x" || c.field === "y")) {
          const original = origin.clips.find((k) => k.id === c.id)!;
          c.to = round(original.to + n[c.field] - i[c.field]);
        }
    }, origin === s);
  }
  function pivotDrag(e: PointerEvent, i: Item) {
    e.stopPropagation();
    const origin = s,
      inv = matrix(world(s, i.id)).invert();
    drag = (m) => {
      const dx = (m.clientX - e.clientX) / z,
        dy = (m.clientY - e.clientY) / z;
      setPivot(
        i,
        (i.pivotX ?? 0) + inv.a * dx + inv.c * dy,
        (i.pivotY ?? 0) + inv.b * dx + inv.d * dy,
        origin,
      );
    };
  }
  function resize(e: PointerEvent, i: Item, h: (typeof handles)[number]) {
    e.stopPropagation();
    if (e.button !== 0) return;
    const origin = s,
      inv = matrix(world(s, i.id)).invert(),
      box = bounds(s, i, true);
    const fixed = {
      x: h.x > 0 ? box.left : h.x < 0 ? box.right : box.x,
      y: h.y > 0 ? box.top : h.y < 0 ? box.bottom : box.y,
    };
    const point = matrix(i).apply(fixed);
    drag = (m) => {
      const dx = (m.clientX - e.clientX) / z,
        dy = (m.clientY - e.clientY) / z;
      let fx = 1 + (h.x * (inv.a * dx + inv.c * dy)) / box.width;
      let fy = 1 + (h.y * (inv.b * dx + inv.d * dy)) / box.height;
      if (m.shiftKey && h.x && h.y)
        fx = fy = Math.abs(fx - 1) > Math.abs(fy - 1) ? fx : fy;
      const stretchX =
          fx === 1
            ? (i.stretchX ?? 1)
            : signedScale(round((i.stretchX ?? 1) * fx)),
        stretchY =
          fy === 1
            ? (i.stretchY ?? 1)
            : signedScale(round((i.stretchY ?? 1) * fy));
      const moved = matrix({ ...i, stretchX, stretchY }).apply(fixed);
      edit(
        {
          stretchX,
          stretchY,
          x: round(i.x + point.x - moved.x),
          y: round(i.y + point.y - moved.y),
        },
        i.id,
        origin === s,
      );
    };
  }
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
    const box = stage.getBoundingClientRect();
    const cx = box.left + pivot.x * z,
      cy = box.top + pivot.y * z;
    const x = e.clientX - cx,
      y = e.clientY - cy;
    drag = (m) => {
      let dx = (m.clientX - e.clientX) / z,
        dy = (m.clientY - e.clientY) / z;
      if (snap && !m.altKey) {
        dx = Math.round((pivot.x + dx) / 64) * 64 - pivot.x;
        dy = Math.round((pivot.y + dy) / 64) * 64 - pivot.y;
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
                        ? Math.round(angle / 15) * 15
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
        tab = "Scripts";
      };
      try {
        const build = await prepare(s, sources);
        if (version !== generation) return;
        run = runScripts(s, build, () => time, logLine, failed);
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
  function key(e: KeyboardEvent) {
    if (e.key === "Escape" && fileMenu.open) {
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
    if (
      audioDraft ||
      creating ||
      editingCue ||
      question ||
      packOpen ||
      e.target instanceof HTMLTextAreaElement
    )
      return;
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
      if (k === "g") e.shiftKey ? dissolve() : createGroup();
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
    else if (e.key.toLowerCase() === "f") focusSelected();
    else if (e.code === "Space") {
      toggle();
      e.preventDefault();
    } else if (e.key === "Delete") remove();
    else if (e.key === "Escape") {
      shapeMenu = false;
      setTool("v");
      select();
    }
  }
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
  function signedScale(n: number, min = 0.001) {
    return n < 0 ? Math.min(-min, n) : Math.max(min, n);
  }
  function number(k: (typeof props)[number] | Field, n: number) {
    if (k === "fontSize") return Math.min(512, Math.max(1, n));
    if (["width", "height"].includes(k)) return Math.max(1, n);
    if (["strokeWidth", "radius"].includes(k)) return Math.max(0, n);
    return ["anchorX", "anchorY", "alpha", "fillAlpha"].includes(k)
      ? Math.min(1, Math.max(0, n))
      : k === "scale"
        ? signedScale(n, 0.01)
        : n;
  }
</script>

<svelte:window
  onkeyup={(e) => {
    if (playing) run?.event("onKeyUp", "", e.key);
  }}
  onpointerdown={(e) => {
    if (fileMenu.open && !fileMenu.contains(e.target as Node))
      fileMenu.open = false;
  }}
  onkeydown={key}
  onpointermove={(e) => drag?.(e)}
  onpointerup={(e) => {
    scriptUp(e);
    dropCue();
  }}
  onpointercancel={() => {
    drag = undefined;
    movingCue = undefined;
    audioDrag = undefined;
  }}
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => e.preventDefault()}
/>
<header inert={opening || !ready}>
  <strong><Orbit size={23} /> Orbit</strong>
  <details class="fileMenu" bind:this={fileMenu}>
    <summary>File ▾</summary>
    <div>
      <button disabled={saving} onclick={chooseFolder}>
        Open Project Folder…
      </button>
      <button
        disabled={saving}
        onclick={() => {
          fileMenu.open = false;
          project.click();
        }}
      >
        Open Project ZIP…
      </button>
      {#if folderPicker}
        <button disabled={saving} onclick={() => saveFolder(true)}>
          Save Project to Folder…
        </button>
        {#if folder}<button disabled={saving} onclick={() => saveFolder()}>
            Save · {folder.handle.name}
          </button>{/if}
      {/if}
      <button
        onclick={() => {
          fileMenu.open = false;
          saveProject();
        }}
      >
        Download ZIP
      </button>
    </div>
  </details>
  <button
    title="New scene"
    disabled={!ready}
    onclick={async () => {
      if (
        await ask({
          title: "New scene",
          message: "Start a new scene?",
          detail: "Your current scene will stay in this project.",
          action: "Create scene",
        })
      )
        addScene();
    }}
  >
    <FilePlus2 />
  </button>
  <button
    title="Open project folder (Ctrl+O)"
    disabled={saving}
    onclick={chooseFolder}
  >
    <FolderOpen />
  </button>
  <button
    title={folder ? "Save project folder" : "Save project ZIP"}
    disabled={!ready || saving}
    onclick={saveCurrent}
  >
    <Save />
  </button>
  <i></i>
  <button title="Undo" disabled={!past.length} onclick={() => undo()}>
    <Undo2 />
  </button>
  <button title="Redo" disabled={!future.length} onclick={() => undo(true)}>
    <Redo2 />
  </button>
  <div class="transport">
    <button
      class="mint"
      title="Play / Pause timeline"
      aria-pressed={playing && !solo && !continuous}
      onclick={() => toggle(false)}
    >
      {#if playing && !solo && !continuous}<Pause />{:else}<Play
          fill="currentColor"
        />{/if}
    </button>
    <button
      class="forever"
      title="Play continuously / Pause"
      aria-pressed={playing && continuous}
      onclick={() => toggle(true)}
    >
      {#if playing && continuous}<Pause />{:else}<Play
          fill="currentColor"
        />{/if}<Infinite />
    </button><button title="Stop" onclick={stop}><Square /></button><code>
      {time.toFixed(2)} s
    </code>
  </div>
  <button class="export" onclick={() => download(s, false)}>
    <Download /> Export JSON
  </button>
</header>
<input
  hidden
  type="file"
  accept=".zip"
  bind:this={project}
  onchange={async (e) => {
    const f = e.currentTarget.files?.[0];
    project.value = "";
    if (f) await replaceProject(f.name, () => openProject(f));
  }}
/>
<input
  type="file"
  hidden
  webkitdirectory
  bind:this={folderInput}
  onchange={(e) => {
    void importDirectory(Array.from(e.currentTarget.files ?? []));
    folderInput.value = "";
  }}
/>
<input
  hidden
  type="file"
  multiple
  accept=".mp3,.wav,.ogg,.m4a,.aac,.webm,.flac,image/png,image/webp,.atlas,.skel,.json,.ttf,.otf,.woff,.woff2,.fnt"
  bind:this={files}
  onchange={(e) => {
    importImages([...(e.currentTarget.files ?? [])], s.width / 2, s.height / 2);
    files.value = "";
  }}
/>
{#snippet keyButton(f: Field)}
  <button
    class={[
      "keyadd",
      { lit: tracks.get(f)?.some((k) => Math.abs(time - k.time) < 0.00001) },
    ]}
    title={"Keyframe " + names[f]}
    onclick={() => insert(f)}
  >
    ◆
  </button>
{/snippet}
{#snippet badge(kind: "image" | "spine" | "sheet" | "font")}
  <span
    class={"assetBadge " + kind}
    title={kind === "spine"
      ? "Spine"
      : kind === "image"
        ? "Image"
        : kind === "sheet"
          ? "Sprite sheet"
          : "Font"}
  >
    {#if kind === "spine"}<Bone />{:else if kind === "image"}<Picture
      />{:else if kind === "sheet"}<Grid2X2 />{:else}<Type />{/if}
  </span>
{/snippet}
<main
  inert={opening || !ready}
  class={{ animating: tab === "Timeline", scripting: tab === "Scripts" }}
>
  <nav>
    <button
      title="Select (V)"
      class={{ active: !hand && tool === "v" }}
      onclick={() => setTool("v")}
    >
      <MousePointer2 />
    </button>
    <button
      title="Move (W)"
      class={{ active: !hand && tool === "w" }}
      onclick={() => setTool("w")}
    >
      <Move />
    </button>
    <button
      title="Rotate (E)"
      class={{ active: !hand && tool === "e" }}
      onclick={() => setTool("e")}
    >
      <RotateCcw />
    </button>
    <button
      title="Scale (R)"
      class={{ active: !hand && tool === "r" }}
      onclick={() => setTool("r")}
    >
      <Scaling />
    </button><button
      title="Edit pivot (P)"
      class={{ active: !hand && tool === "p" }}
      onclick={() => setTool("p")}
    >
      <Crosshair />
    </button>
    <button title="Pan" class={{ active: hand }} onclick={() => (hand = true)}>
      <Hand />
    </button>
    <hr />
    <button
      title="Add sound · select audio and optional sprite JSON"
      onclick={() => files.click()}
    >
      <Volume2 />
    </button>
    <button
      title="Add Spine · select JSON or SKEL, atlas and textures"
      onclick={() => files.click()}
    >
      <Bone />
    </button>
    <button title="Add sprite" onclick={() => files.click()}>
      <ImagePlus />
    </button>
    <button
      title="Graphics"
      class={{ active: shapeMenu || tool === "draw" }}
      onclick={() => (shapeMenu = !shapeMenu)}
    >
      <Shapes />
    </button>
    {#if shapeMenu}<div class="shapeMenu">
        {#each shapes as kind, j}<button
            onclick={() => {
              shape = kind;
              stop();
              select();
              setTool("draw");
              shapeMenu = false;
            }}
          >
            {["▭", "▢", "○", "⬭", "⬡", "☆", "╱"][j]}
            {kind}
          </button>{/each}
      </div>{/if}
    <button title="Add text" onclick={() => addText()}><Type /></button>
    <button title="Add bitmap text" disabled={fontBusy} onclick={paintSlot}>
      <LetterText />
    </button>
    <button title="New container" onclick={() => createGroup(true)}>
      <FolderPlus />
    </button>
    <button
      title="Group (Ctrl+G)"
      disabled={!obj}
      onclick={() => createGroup()}
    >
      <Group />
    </button>
    <button
      title="Ungroup (Ctrl+Shift+G)"
      disabled={!obj?.group}
      onclick={dissolve}
    >
      <Ungroup />
    </button>
    <button title="Duplicate" disabled={!obj} onclick={duplicate}>
      <Copy />
    </button>
    <button
      title="Delete"
      disabled={!activeSound && (!obj || blocked(obj))}
      onclick={remove}
    >
      <Trash2 />
    </button>
  </nav>
  <aside
    ondragover={locateSlot}
    ondragleave={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) slot = -1;
    }}
    ondrop={dropRow}
  >
    <div class="panelTabs">
      <button
        class={{ chosen: !layerPanel }}
        onclick={() => (layerPanel = false)}
      >
        Hierarchy
      </button><button
        class={{ chosen: layerPanel }}
        onclick={() => (layerPanel = true)}
      >
        Layers
      </button>
    </div>
    {#if layerPanel}
      <h3>
        Render Layers <button
          title="New layer"
          onclick={() => layerAction("", 1)}
        >
          <Plus />
        </button>
      </h3>
      {#each [...(s.layers ?? [])].reverse() as layer}
        <div class="layerRow">
          <input
            aria-label="Layer name"
            value={layer.name}
            onchange={(e) =>
              update(
                (d) =>
                  (d.layers!.find((l) => l.id === layer.id)!.name =
                    e.currentTarget.value.trim() || layer.name),
              )}
          />
          <button title="Raise layer" onclick={() => layerAction(layer.id, 1)}>
            <ChevronUp />
          </button>
          <button title="Lower layer" onclick={() => layerAction(layer.id, -1)}>
            <ChevronDown />
          </button>
          <button title="Delete layer" onclick={() => layerAction(layer.id, 0)}>
            <Trash2 />
          </button>
        </div>
        {#each s.items.filter((i) => i.layer === layer.id) as member}
          <button
            class={{ active: selection.includes(member.id) }}
            onclick={(e) => pick(member.id, e)}
          >
            {member.name}
          </button>
        {/each}
      {/each}
      <small class="hint">
        Layers draw above Scene. Assign objects in Inspector.
      </small>
    {:else}
      <button class="scene" onclick={() => select()}>
        <ChevronDown /><Folder />{s.name}
      </button>
      {#each rows as { item: i, depth }, index (i.id)}
        <div
          class={[
            "row",
            {
              active: selection.includes(i.id),
              nest: inside === i.id,
              before: slot === index,
              after: slot === rows.length && index === slot - 1,
            },
          ]}
          style:padding-left={depth * 12 + 3 + "px"}
        >
          {#if i.group}<button
              title="Toggle container"
              onclick={() =>
                (collapsed = collapsed.includes(i.id)
                  ? collapsed.filter((n) => n !== i.id)
                  : [...collapsed, i.id])}
            >
              {collapsed.includes(i.id) ? "▸" : "▾"}
            </button>{/if}
          <button
            class="name"
            draggable="true"
            ondragstart={(e) => {
              moving = i.id;
              e.dataTransfer!.effectAllowed = "move";
              e.dataTransfer!.setData("application/x-orbit-item", i.id);
            }}
            ondragend={endMove}
            onclick={(e) => pick(i.id, e)}
          >
            {#if i.group}<Folder
              />{:else if s.assets.find((a) => a.id === i.asset)?.spine}<Bone
              />{:else if i.text !== undefined}<Type />{:else if i.shape}<Shapes
              />{:else}<Picture />{/if}<span>
              {i.name}
            </span>
          </button>
          <button
            title="Lock"
            onclick={() => edit({ locked: !i.locked }, i.id)}
          >
            {#if i.locked}<Lock />{:else}<LockOpen />{/if}
          </button>
          <button
            title="Visibility"
            onclick={() => edit({ visible: !i.visible }, i.id)}
          >
            {#if i.visible}<Eye />{:else}<EyeOff />{/if}
          </button>
        </div>
      {/each}
      <div class="order">
        <button disabled={!obj} title="Bring forward" onclick={() => order(1)}>
          <ChevronUp />
        </button><button
          disabled={!obj}
          title="Send backward"
          onclick={() => order(-1)}
        >
          <ChevronDown />
        </button>{s.items.length} objects
      </div>
    {/if}
  </aside>
  <section>
    <div class="bar">
      <button onclick={() => select()}><Layers /> Scene</button>
      <select
        class="scenePicker"
        aria-label="Active scene"
        value={activeScene}
        onchange={(e) => activate(workspaces, e.currentTarget.selectedIndex)}
      >
        {#each workspaces as w, i}<option value={i}>
            {i + 1} · {w.doc.name}
          </option>{/each}
      </select>
      <small>
        {s.width} × {s.height}
      </small><b></b>
      <button
        title="Focus selection (F)"
        disabled={!obj}
        onclick={focusSelected}
      >
        F
      </button>
      <button
        title="Snap to 64px grid"
        class={{ active: snap }}
        onclick={() => {
          snap = !snap;
          if (snap) grid = true;
        }}
      >
        <Magnet />
      </button>
      <button
        title="Grid"
        class={{ active: grid }}
        onclick={() => (grid = !grid)}
      >
        <Grid2X2 />
      </button><i></i>
      <button
        title="Zoom out"
        onclick={() => (zoom = Math.max(0.1, zoom / 1.2))}
      >
        <ZoomOut />
      </button>{Math.round(z * 100)}%
      <button title="Zoom in" onclick={() => (zoom = Math.min(6, zoom * 1.2))}>
        <ZoomIn />
      </button><button title="Fit" onclick={fit}><Maximize /></button>
    </div>
    <div
      role="application"
      class={["viewport", { hand, drawing: tool === "draw" }]}
      bind:clientWidth={vw}
      bind:clientHeight={vh}
      onpointerdown={pointer}
      onpointermove={(e) => {
        if (run && playing) hover(scriptHit(e));
      }}
      onpointerleave={() => hover("")}
      ondblclick={startWriting}
      onwheel={(e) =>
        (zoom = Math.max(0.1, Math.min(6, zoom * Math.exp(-e.deltaY * 0.001))))}
      ondrop={(e) => drop(e, true)}
      ondragover={(e) => e.preventDefault()}
    >
      <div
        class="stage"
        bind:this={stage}
        style:width={s.width * z + "px"}
        style:height={s.height * z + "px"}
        style:transform={"translate(" + px + "px," + py + "px)"}
      >
        <div class="host" bind:this={host}></div>
        {#if grid && !preview}<div
            class="grid"
            style:background-size={64 * z + "px " + 64 * z + "px"}
          ></div>{/if}
        {#if ready && !playing && s.audioClips?.length && !hand}
          <div class="soundMarkers">
            <button
              class={[
                "soundMarker",
                { muted: s.audioClips.every((c) => c.muted) },
              ]}
              aria-label={"Scene sounds (" + s.audioClips.length + ")"}
              aria-pressed={!!activeSound}
              title="Inspect scene sounds"
              onpointerdown={(e) => {
                if (e.button === 0) e.stopPropagation();
              }}
              onclick={() => selectSound(activeSound ?? s.audioClips![0])}
            >
              {#if s.audioClips.every((c) => c.muted)}<VolumeX />{:else}<Volume2
                />{/if}
              <small>{s.audioClips.length}</small>
            </button>
          </div>
        {/if}
        {#if ready && (!preview || timelineEdit)}
          {#each outlines as o}
            <div
              class="bounds"
              style:left={o.left * z + "px"}
              style:top={o.top * z + "px"}
              style:width={Math.max(1, o.width * z) + "px"}
              style:height={Math.max(1, o.height * z) + "px"}
              style:transform={o.css}
            >
              {#if !hand && !blocked(o.i) && chosen.length === 1 && (tool === "r" || tool === "v") && o.width && o.height}
                {#each handles as h}
                  {#if h.x && h.y}
                    <button
                      class="rotateZone"
                      aria-label={"Rotate " + h.dir}
                      title="Rotate · Shift snaps to 15°"
                      style:left={"calc(" +
                        (h.x + 1) * 50 +
                        "% + " +
                        h.x * 12 +
                        "px)"}
                      style:top={"calc(" +
                        (h.y + 1) * 50 +
                        "% + " +
                        h.y * 12 +
                        "px)"}
                      onpointerdown={(e) => gesture(e, "e")}
                    >
                      ↻
                    </button>
                  {/if}
                  <button
                    class="scaleHandle"
                    aria-label={"Resize " + h.dir}
                    title={keyPose
                      ? "Key uniform scale"
                      : h.x && h.y
                        ? "Scale X & Y · Shift locks ratio"
                        : h.x
                          ? "Scale X"
                          : "Scale Y"}
                    style:cursor={h.dir + "-resize"}
                    style:left={(h.x + 1) * 50 + "%"}
                    style:top={(h.y + 1) * 50 + "%"}
                    onpointerdown={(e) =>
                      keyPose ? gesture(e, "r") : resize(e, o.i, h)}
                  ></button>
                {/each}
              {:else}<em></em><em></em><em></em><em></em>{/if}
            </div>
          {/each}
          {#each outlines as o}
            {#if !o.i.group}
              <div
                class={[
                  "anchorDot",
                  {
                    coincident:
                      !hand &&
                      !chosen.some(blocked) &&
                      o === outlines.at(-1) &&
                      tool !== "v" &&
                      Math.hypot(o.anchor.x - o.w.x, o.anchor.y - o.w.y) * z <
                        14,
                  },
                ]}
                role="img"
                aria-label={"Anchor · " + o.i.name}
                style:left={o.anchor.x * z + "px"}
                style:top={o.anchor.y * z + "px"}
              ></div>
            {/if}
          {/each}
          {#if outlines.length && !hand && !chosen.some(blocked)}
            <div
              class="gizmo"
              style:left={outlines.at(-1)!.w.x * z + "px"}
              style:top={outlines.at(-1)!.w.y * z + "px"}
            >
              {#if tool === "w"}
                <button
                  class="axisX"
                  title="Move X"
                  onpointerdown={(e) => gesture(e, "x")}
                >
                  →
                </button>
                <button
                  class="axisY"
                  title="Move Y"
                  onpointerdown={(e) => gesture(e, "y")}
                >
                  ↑
                </button>
              {:else if tool === "e"}
                <button
                  class="ring"
                  title="Drag to rotate"
                  onpointerdown={(e) => gesture(e, "e")}
                ></button>
              {/if}
              {#if !keyPose && chosen.length === 1 && (tool === "r" || tool === "p")}
                <button
                  class="pivot editPivot"
                  title="Drag pivot · Double-click to reset"
                  onpointerdown={(e) => pivotDrag(e, chosen[0])}
                  ondblclick={() => setPivot(chosen[0], 0, 0)}
                >
                  <Crosshair />
                </button>
              {:else if tool !== "v" || obj?.group}
                <button
                  class="pivot"
                  title="Move selection"
                  onpointerdown={(e) => gesture(e, "w")}
                ></button>
              {/if}
            </div>
          {/if}
        {/if}
        {#if writing && obj}
          <textarea
            class="stageText"
            aria-label="Edit on stage"
            style:left={world(s, obj.id).x * z + "px"}
            style:top={world(s, obj.id).y * z + "px"}
            bind:value={draft}
            {@attach (el) => {
              el.focus();
              el.select();
            }}
            onblur={finishWriting}
            onpointerdown={(e) => e.stopPropagation()}
            onkeydown={(e) => {
              if (e.key === "Escape") writing = false;
              else if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                finishWriting();
              }
            }}></textarea>
        {/if}
        {#if !s.items.length && !s.audioClips?.length && ready}<div
            class="empty"
          >
            Drop images or Spine files here
          </div>{/if}
      </div>
      {#if tool === "draw"}<div class="notice">
          {shape} · Drag to draw · Esc to cancel
        </div>{:else if message}<div class="notice">{message}</div>{/if}
    </div>
  </section>

  <aside class="right">
    <h3><SlidersHorizontal /> Inspector</h3>
    {#if activeSound && !audioDraft}
      <div class="panel soundInspector">
        <div class="identity">
          {#if activeSound.muted}<VolumeX />{:else}<Volume2 />{/if}<strong>
            {soundLabel(activeSound)}
          </strong>
        </div>
        {#if (s.audioClips?.length ?? 0) > 1}
          <label>
            Instance
            <select
              aria-label="Sound instance"
              value={activeSound.id}
              onchange={(e) =>
                selectSound(s.audioClips![e.currentTarget.selectedIndex])}
            >
              {#each s.audioClips ?? [] as c, i (c.id)}
                <option value={c.id}>
                  #{i + 1} · {soundLabel(c)} · {c.start.toFixed(2)}s{c.muted
                    ? " · Muted"
                    : ""}
                </option>
              {/each}
            </select>
          </label>
        {/if}
        <h4>Audio Source</h4>
        <SoundFields
          assets={s.sounds!}
          clip={activeSound}
          change={inspectSound}
        />
        <button
          class="add"
          onclick={() => {
            tab = "Timeline";
            seek(activeSound!.start);
          }}
        >
          <Film />Show in Timeline
        </button>
        <button class="add" onclick={remove}><Trash2 />Delete clip</button>
      </div>
    {:else if obj}
      <div class="panel">
        <div class="identity">
          {#if obj.group}<Folder />{:else if obj.text !== undefined}<Type
            />{:else if obj.shape}<Shapes />{:else if region}<canvas
              class="thumb"
              {@attach thumbnail(obj.asset, region)}
            ></canvas>{:else}<img
              src={imagesById.get(obj.asset)}
              alt=""
            />{/if}<input
            aria-label="Object name"
            value={obj.name}
            onchange={(e) => edit({ name: e.currentTarget.value })}
          />
        </div>
        <fieldset disabled={blocked(obj)}>
          {#if obj.text !== undefined}
            <h4>{obj.bitmap ? "Bitmap Text" : "Text"}</h4>
            <textarea
              aria-label="Content"
              value={obj.text}
              onchange={(e) => edit({ text: e.currentTarget.value })}
            ></textarea>
            <label>
              Font<select
                aria-label="Font family"
                value={obj.font}
                onchange={(e) => edit({ font: e.currentTarget.value })}
              >
                {#if !obj.bitmap}{#each ["Arial", "Georgia", "Verdana", "Impact", "Courier New", "Segoe UI"] as font}<option>
                      {font}
                    </option>{/each}
                {/if}{#each (s.fonts ?? []).filter((f) => !!f.page === !!obj?.bitmap) as f}<option
                    value={f.id}
                  >
                    {f.name}
                  </option>{/each}
              </select><button
                title="Import font"
                onclick={() => files.click()}
              >
                <Plus />
              </button>
            </label>
            {#if obj.bitmap}<button
                class="sheetBrowse"
                onclick={() => browseSheet(obj!.font!)}
              >
                <LetterText /> Browse glyphs
              </button>{/if}
            {#each fields.slice(5) as k}
              <div class="propfield detail">
                {@render keyButton(k)}<label>
                  {names[k]}<input
                    type="number"
                    value={value(k)}
                    onchange={(e) => property(k, e.currentTarget.valueAsNumber)}
                  />
                </label>
              </div>
            {/each}
            <label>
              Align<select
                value={obj.align}
                onchange={(e) =>
                  edit({ align: e.currentTarget.value as Item["align"] })}
              >
                <option>left</option><option>center</option><option>
                  right
                </option>
              </select>
            </label>
            <label>
              Line height<input
                type="number"
                min="0"
                value={obj.lineHeight ?? 0}
                onchange={(e) =>
                  edit({ lineHeight: Math.max(0, +e.currentTarget.value) })}
              />
            </label>
            <label>
              Wrap width<input
                type="number"
                min="0"
                value={obj.wrap ?? 0}
                onchange={(e) =>
                  edit({ wrap: Math.max(0, +e.currentTarget.value) })}
              />
            </label>
            {#if !obj.bitmap}<label>
                Fill<input
                  type="color"
                  value={obj.fill}
                  onchange={(e) => edit({ fill: e.currentTarget.value })}
                />
                Stroke<input
                  type="color"
                  value={obj.stroke}
                  onchange={(e) => edit({ stroke: e.currentTarget.value })}
                />
              </label>
              <div class="textButtons">
                {#each ["bold", "italic", "shadow"] as prop}<button
                    class={{ active: obj[prop as "bold"] }}
                    onclick={() => edit({ [prop]: !obj?.[prop as "bold"] })}
                  >
                    {prop}
                  </button>{/each}
              </div>
            {/if}{:else if obj.shape}
            <h4>{obj.shape}</h4>
            {#each fields.slice(5) as k}
              <div class="propfield detail">
                {@render keyButton(k)}<label>
                  {names[k]}<input
                    type="number"
                    step={k === "fillAlpha" ? 0.05 : 1}
                    value={value(k)}
                    onchange={(e) => property(k, e.currentTarget.valueAsNumber)}
                  />
                </label>
              </div>
            {/each}
            {#if obj.shape === "Star" || obj.shape === "Polygon"}<label>
                Points<input
                  type="number"
                  min="3"
                  max="32"
                  value={obj.sides}
                  onchange={(e) =>
                    edit({
                      sides: Math.min(
                        32,
                        Math.max(3, +e.currentTarget.value || 3),
                      ),
                    })}
                />
              </label>{/if}
            {#if obj.shape !== "Line"}<label>
                Fill<input
                  type="checkbox"
                  checked={obj.filled}
                  onchange={(e) => edit({ filled: e.currentTarget.checked })}
                /><input
                  aria-label="Fill color"
                  type="color"
                  value={obj.fill}
                  onchange={(e) => edit({ fill: e.currentTarget.value })}
                />
              </label>{/if}
            <label>
              Stroke<input
                type="color"
                value={obj.stroke}
                onchange={(e) => edit({ stroke: e.currentTarget.value })}
              />
            </label>
            <label>
              Alignment<select
                value={obj.strokeAlign}
                onchange={(e) => edit({ strokeAlign: +e.currentTarget.value })}
              >
                <option value={0}>Inside</option><option value={0.5}>
                  Center
                </option><option value={1}>Outside</option>
              </select>
            </label>
          {:else if sourceAsset?.spine && obj.playback && live}
            <h4>Spine · 4.2</h4>
            <div class="controlsSpine">
              <button onclick={() => editCue("name")}>+ Animation</button>
              <button
                disabled={!sourceAsset.spine.skins.length}
                onclick={() => editCue("skin")}
              >
                + Skin
              </button>
              <button onclick={() => editCue("speed")}>+ Speed</button>
            </div>
            <label>
              Animation<select
                aria-label="Spine animation"
                value={obj.playback.name}
                onchange={(e) => settings({ name: e.currentTarget.value })}
              >
                {#each Object.keys(sourceAsset.spine.clips) as name}<option>
                    {name}
                  </option>{/each}
              </select>
            </label>
            <label>
              Skin<select
                aria-label="Spine skin"
                value={obj.playback.skin}
                onchange={(e) => settings({ skin: e.currentTarget.value })}
              >
                {#each sourceAsset.spine.skins as skin}<option>
                    {skin}
                  </option>{/each}
              </select>
            </label>
            <div class="props">
              <label>
                Speed<input
                  type="number"
                  min=".01"
                  step=".1"
                  value={obj.playback.speed}
                  onchange={(e) =>
                    settings({ speed: Math.max(0.01, +e.currentTarget.value) })}
                />
              </label>
              <label>
                Mix (s)<input
                  type="number"
                  min="0"
                  step=".05"
                  value={obj.playback.mix}
                  onchange={(e) =>
                    settings({ mix: Math.max(0, +e.currentTarget.value) })}
                />
              </label>
              <label>
                Track<input
                  type="number"
                  min="0"
                  max="31"
                  value={obj.playback.track}
                  onchange={(e) =>
                    settings({
                      track: Math.max(
                        0,
                        Math.min(31, Math.floor(+e.currentTarget.value)),
                      ),
                    })}
                />
              </label>
            </div>
            <div class="rigChecks">
              <label>
                <input
                  type="checkbox"
                  checked={obj.playback.loop}
                  onchange={(e) => settings({ loop: e.currentTarget.checked })}
                />Loop
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={obj.playback.autoPlay}
                  onchange={(e) =>
                    settings({ autoPlay: e.currentTarget.checked })}
                />Auto Play
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={debugRig === selected}
                  onchange={(e) =>
                    (debugRig = e.currentTarget.checked ? selected : "")}
                />Debug bones &amp; bounds
              </label>
            </div>
            <label>
              Preview time
              <input
                type="range"
                aria-label="Spine preview time"
                min="0"
                step=".001"
                max={sourceAsset.spine.clips[obj.playback.name] /
                  obj.playback.speed}
                value={solo
                  ? obj.playback.loop && !scrubbingClip
                    ? soloTime %
                      (sourceAsset.spine.clips[obj.playback.name] /
                        obj.playback.speed || 1)
                    : soloTime
                  : 0}
                oninput={(e) => {
                  if (!solo) stop();
                  solo = true;
                  scrubbingClip = true;
                  playing = false;
                  soloTime = +e.currentTarget.value;
                }}
              />
            </label>
            <div class="controlsSpine">
              <button title="Preview Spine" onclick={previewClip}>
                {#if playing && solo}<Pause />{:else}<Play />{/if}
              </button>
              <button title="Reset Spine" onclick={stop}><Square /></button>
              <small>
                {live.name} · {sourceAsset.spine.clips[live.name].toFixed(2)} s
              </small>
            </div>
          {:else if !obj.group}
            <label>
              Texture<select
                aria-label="Texture source"
                value={obj.asset}
                onchange={(e) => changeAsset(e.currentTarget.value)}
              >
                {#each s.assets.filter((a) => !a.spine) as a}<option
                    value={a.id}
                  >
                    {a.frames ? "▦ " : ""}{a.name}
                  </option>{/each}
              </select>
            </label>
            {#if sourceAsset?.frames && region}
              {#if sourceAsset.animations && Object.keys(sourceAsset.animations).length}
                <button
                  class="add"
                  onclick={() =>
                    obj?.playback
                      ? edit({ playback: undefined, frame: live?.key })
                      : settingsFromAsset()}
                >
                  {obj.playback ? "Use static frame" : "Animate sprite"}
                </button>
              {/if}
              {#if obj.playback}
                <AnimationPanel
                  p={obj.playback}
                  asset={sourceAsset}
                  time={solo ? soloTime : time}
                  playing={playing && solo}
                  settings={soloSettings}
                  change={settings}
                  keyAt={editCue}
                  locked={blocked(obj)}
                  {reorder}
                  toggle={previewClip}
                  {stop}
                  open={() => {
                    browseSheet(obj!.asset);
                    adding = true;
                  }}
                />
              {:else}
                <label>
                  Frame<select
                    aria-label="Sprite frame"
                    value={obj.frame}
                    onchange={(e) => edit({ frame: e.currentTarget.value })}
                  >
                    {#each sourceAsset.frames as f}<option value={f.name}>
                        {f.name}
                      </option>{/each}
                  </select>
                </label>
              {/if}<button
                class="sheetBrowse"
                onclick={() => browseSheet(obj!.asset)}
              >
                <Grid2X2 /> Browse frames · {region.width} × {region.height}
              </button>
            {/if}
          {/if}
          <label>
            Parent<select
              aria-label="Parent"
              value={obj.parent ?? ""}
              onchange={(e) =>
                update((d) =>
                  reparent(
                    d,
                    d.items.find((i) => i.id === selected)!,
                    e.currentTarget.value || undefined,
                  ),
                )}
            >
              <option value="">Scene</option>
              {#each s.items.filter((n) => n.group && !subtree( s, [selected] ).includes(n)) as parent}<option
                  value={parent.id}
                >
                  {parent.name}
                </option>{/each}
            </select>
          </label>
          <label>
            Layer<select
              aria-label="Render layer"
              value={obj.layer ?? ""}
              onchange={(e) => {
                const layer = e.currentTarget.value || undefined;
                update((d) => {
                  for (const i of d.items)
                    if (selection.includes(i.id)) i.layer = layer;
                });
              }}
            >
              <option value="">Scene</option>
              {#each s.layers ?? [] as l}<option value={l.id}>
                  {l.name}
                </option>{/each}
            </select><button
              title="Create render layer"
              onclick={() => {
                layerPanel = true;
                layerAction("", 1);
              }}
            >
              <Plus />
            </button>
          </label>
          <div class="align">
            {#each ["Left", "Center", "Right", "Top", "Middle", "Bottom"] as name, j}
              <button
                title={"Align " + name}
                onclick={() => align(j < 3 ? "x" : "y", (j % 3) - 1)}
              >
                {["⇤", "↔", "⇥", "⤒", "↕", "⤓"][j]}
              </button>
            {/each}
          </div>
          <h4>
            <Move /> Transform
            <span class="flipTools">
              {#each [{ axis: "stretchX", factor: obj.stretchX ?? 1 }, { axis: "stretchY", factor: obj.stretchY ?? 1 }] as { axis, factor }}
                <button
                  title={axis === "stretchX"
                    ? "Flip horizontal"
                    : "Flip vertical"}
                  aria-pressed={factor * value("scale") < 0}
                  onclick={() => edit({ [axis]: -factor })}
                >
                  {#if axis === "stretchX"}<FlipHorizontal2
                    />{:else}<FlipVertical2 />{/if}
                </button>
              {/each}
            </span>
          </h4>
          <div class="props">
            {#each props as k, j}
              {#if j < (obj.group ? 4 : 6)}
                <div class="propfield">
                  {#if k !== "anchorX" && k !== "anchorY"}{@render keyButton(
                      k,
                    )}{/if}
                  <label>
                    {labels[j]}<input
                      type="number"
                      step={j < 2 || j === 3 ? 1 : 0.05}
                      value={k === "anchorX" || k === "anchorY"
                        ? obj[k]
                        : value(k)}
                      onchange={(e) =>
                        property(k, e.currentTarget.valueAsNumber)}
                    />
                  </label>
                </div>
              {/if}
            {/each}
          </div>
          <div class="props extraTransform">
            {#each ["stretchX", "stretchY"] as axis}
              <label>
                Scale {axis === "stretchX" ? "X" : "Y"}<input
                  type="number"
                  step=".01"
                  value={round((obj[axis as "stretchX"] ?? 1) * value("scale"))}
                  onchange={(e) => {
                    if (
                      obj &&
                      value("scale") &&
                      Number.isFinite(e.currentTarget.valueAsNumber)
                    )
                      edit({
                        [axis]:
                          signedScale(e.currentTarget.valueAsNumber) /
                          value("scale"),
                      });
                  }}
                />
              </label>
            {/each}
            {#each ["pivotX", "pivotY"] as axis}
              <label>
                Pivot {axis === "pivotX" ? "X" : "Y"}<input
                  type="number"
                  step="1"
                  value={obj[axis as "pivotX"] ?? 0}
                  onchange={(e) => {
                    const v = e.currentTarget.valueAsNumber;
                    if (obj && Number.isFinite(v))
                      setPivot(
                        obj,
                        axis === "pivotX" ? v : (obj.pivotX ?? 0),
                        axis === "pivotY" ? v : (obj.pivotY ?? 0),
                      );
                  }}
                />
              </label>
            {/each}
          </div>
          <h4><Eye /> Appearance</h4>
          <div class="alphaField">
            <label>
              Alpha<input
                type="range"
                min="0"
                max="1"
                step=".01"
                value={value("alpha")}
                onchange={(e) =>
                  property("alpha", e.currentTarget.valueAsNumber)}
              />{Math.round(value("alpha") * 100)}%
            </label>{@render keyButton("alpha")}
          </div>
          <label>
            Tint<input
              type="color"
              value={obj.tint}
              onchange={(e) => edit({ tint: e.currentTarget.value })}
            />{obj.tint}
          </label>
          <label>
            Blend<select
              value={obj.blend}
              onchange={(e) =>
                edit({ blend: e.currentTarget.value as Item["blend"] })}
            >
              {#each ["normal", "add", "multiply", "screen"] as b}<option>
                  {b}
                </option>{/each}
            </select>
          </label>
          <h4><FileCode2 /> Components</h4>
          {#each obj.components ?? [] as component, index}
            <div class="componentBox">
              <div class="componentTitle">
                <input
                  type="checkbox"
                  aria-label={"Enable " + component.script}
                  checked={component.enabled}
                  onchange={() =>
                    componentChange(index, (b) => (b.enabled = !b.enabled))}
                />
                <button
                  disabled={!Object.hasOwn(sources, component.script)}
                  onclick={() => showScript(component.script)}
                >
                  {component.script}
                </button>
                <button
                  title={"Remove " + component.script}
                  onclick={() =>
                    edit({
                      components: obj!.components!.filter(
                        (_, j) => j !== index,
                      ),
                    })}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              {#if !Object.hasOwn(sources, component.script)}<small>
                  Missing script
                </small>{/if}
              {#each schemas[component.script] ?? [] as spec}
                <label>
                  {spec.name}
                  {#if spec.kind === "Spine" || spec.kind === "AudioClip"}
                    <select
                      value={component.values[spec.name] ?? ""}
                      ondragover={(e) => e.preventDefault()}
                      ondrop={(e) => bindReference(e, index, spec)}
                      onchange={(e) =>
                        componentChange(
                          index,
                          (b) => (b.values[spec.name] = e.currentTarget.value),
                        )}
                    >
                      <option value="">None</option>
                      {#if spec.kind === "Spine"}
                        {#each s.items.filter( (i) => s.assets.some((a) => a.id === i.asset && a.spine) ) as target}
                          <option value={target.id}>{target.name}</option>
                        {/each}
                      {:else}
                        {#each s.sounds ?? [] as sound}
                          {#each sound.regions as region}
                            <option value={sound.id + "/" + region.name}>
                              {sound.name} · {region.name}
                            </option>
                          {/each}
                        {/each}
                      {/if}
                    </select>
                  {:else if spec.kind === "Boolean"}
                    <input
                      type="checkbox"
                      checked={!!(component.values[spec.name] ?? spec.value)}
                      onchange={(e) =>
                        componentChange(
                          index,
                          (b) =>
                            (b.values[spec.name] = e.currentTarget.checked),
                        )}
                    />
                  {:else}
                    <input
                      type={spec.kind === "Number" ? "number" : "text"}
                      step="any"
                      value={component.values[spec.name] ?? spec.value}
                      onchange={(e) =>
                        componentChange(
                          index,
                          (b) =>
                            (b.values[spec.name] =
                              spec.kind === "Number"
                                ? e.currentTarget.valueAsNumber
                                : e.currentTarget.value),
                        )}
                    />
                  {/if}
                </label>
              {/each}
            </div>
          {/each}
          <select
            aria-label="Add Component"
            onchange={(e) => {
              const script = e.currentTarget.value;
              e.currentTarget.value = "";
              if (script === "new") tab = "Scripts";
              else if (script)
                edit({
                  components: [
                    ...(obj!.components ?? []),
                    { script, enabled: true, values: {} },
                  ],
                });
            }}
          >
            <option value="">+ Add Component</option>
            {#each Object.keys(sources) as file}<option value={file}>
                {file}
              </option>{/each}
            <option value="new">New script…</option>
          </select>
          <h4><Film /> Animation</h4>
          <button class="add" onclick={() => (tab = "Timeline")}>
            <Film /> Open timeline
          </button>
        </fieldset>
      </div>
    {:else}
      <div class="panel">
        <h4>Scene settings</h4>
        {#if slots.length > 1}<button onclick={deleteScene}>
            <Trash2 /> Delete scene
          </button>{/if}
        <label>
          Name<input
            value={s.name}
            onchange={(e) => update((d) => (d.name = e.currentTarget.value))}
          />
        </label>
        {#each ["width", "height"] as k}
          <label>
            {k}<input
              type="number"
              value={s[k as "width"]}
              onchange={(e) =>
                update(
                  (d) => (d[k as "width"] = e.currentTarget.valueAsNumber),
                )}
            />
          </label>
        {/each}
        <label>
          Background<input
            type="color"
            value={s.background}
            onchange={(e) =>
              update((d) => (d.background = e.currentTarget.value))}
          />
        </label>
      </div>
    {/if}
  </aside>
  <div
    class="bottom"
    role="region"
    ondrop={(e) => drop(e, false)}
    ondragover={(e) => e.preventDefault()}
  >
    <div class="tabs">
      <button
        class={{ chosen: tab === "Assets" }}
        onclick={() => {
          stop();
          tab = "Assets";
        }}
      >
        <Folder /> Assets
      </button>
      <button
        class={{ chosen: tab === "Timeline" }}
        onclick={() => (tab = "Timeline")}
      >
        <Film /> Timeline
      </button>
      <button
        class={{ chosen: tab === "Scripts" }}
        onclick={() => (tab = "Scripts")}
      >
        <FileCode2 /> Scripts
      </button><b></b>
      {#if tab === "Assets"}
        {#if soundSheet}
          <button onclick={() => browseSheet("")}>‹ All assets</button>
          <small>{soundSheet.name} · {soundSheet.regions.length} cues</small>
          <input
            class="sheetSearch"
            aria-label="Filter sounds"
            placeholder="Filter sounds"
            bind:value={search}
          />
        {:else if bitmap}
          <button onclick={() => browseSheet("")}>‹ All assets</button>
          <small>{bitmap.name} · {glyphs(bitmap).length}</small>
          <input
            class="sheetSearch"
            placeholder="Filter glyphs"
            bind:value={search}
          />
          <button
            title="Export bitmap font ZIP"
            onclick={() => exportFont(bitmap!)}
          >
            <Download /> Font
          </button>
        {:else if sheet}
          <button onclick={() => browseSheet("")}>‹ All assets</button>
          <input
            class="sheetSearch"
            placeholder="Filter frames"
            bind:value={search}
          />
          {#if selectedFrames.length || adding}
            <button
              class="mint"
              disabled={!selectedFrames.length}
              onclick={() => {
                if (adding && obj?.playback) {
                  const name = live?.name ?? obj.playback.name;
                  reorder(name, [
                    ...sheet!.animations![name],
                    ...selectedFrames,
                  ]);
                  adding = false;
                  selectedFrames = [];
                } else createSequence();
              }}
            >
              {adding ? "Append" : "Animate"} ({selectedFrames.length})
            </button>
            <button
              onclick={() => {
                adding = false;
                selectedFrames = [];
              }}
            >
              Cancel
            </button>
          {:else if Object.keys(sheet.animations ?? {}).length}
            <select
              class="seqSelect"
              aria-label="Add animation"
              onchange={(e) => {
                if (e.currentTarget.value) spawn(e.currentTarget.value);
                e.currentTarget.value = "";
              }}
            >
              <option value="">+ Animation</option>
              {#each Object.keys(sheet.animations ?? {}) as name}<option>
                  {name}
                </option>{/each}
            </select>
          {:else}<small>Ctrl / Shift + click</small>{/if}
          <button title="Export atlas ZIP" onclick={() => exportSheet(sheet!)}>
            <Download /> Atlas
          </button>
        {:else}
          <button onclick={packStart}><Grid2X2 /> Create atlas</button>
          <button
            title="Select atlas JSON and PNG or WebP together"
            onclick={() => files.click()}
          >
            Import atlas
          </button>
        {/if}
        <button onclick={() => files.click()}>
          <Plus /> Import
        </button>
      {:else if tab === "Scripts"}
        <small>
          {compiling
            ? "Compiling…"
            : run
              ? "Run · Stop to edit"
              : "TypeScript · Run with ▶ ∞"}
        </small>
      {:else}
        <button
          title="Add audio clip"
          onclick={() => soundDialog(s.sounds?.[0])}
        >
          <Volume2 /> + Sound
        </button>
        <button
          aria-pressed={autoKey}
          class="autoKey"
          title="Auto Key · record changed transforms on drag"
          onclick={() => (autoKey = !autoKey)}
        >
          ● Auto Key
        </button>
        <button
          title="Previous key"
          onclick={() =>
            seek(frameTimes.filter((t) => t < time - 0.00001).at(-1) ?? 0)}
        >
          ◀
        </button>
        <input
          class="clock"
          aria-label="Playhead seconds"
          type="number"
          min="0"
          step=".01"
          value={+time.toFixed(3)}
          onchange={(e) => {
            if (Number.isFinite(e.currentTarget.valueAsNumber)) {
              length = Math.max(
                length,
                Math.ceil(e.currentTarget.valueAsNumber),
              );
              seek(e.currentTarget.valueAsNumber);
            }
          }}
        />
        <button
          title="Next key"
          onclick={() =>
            seek(frameTimes.find((t) => t > time + 0.00001) ?? end)}
        >
          ▶
        </button>
        <button
          title="Extend ruler by 1 second"
          onclick={() => (length = span + 1)}
        >
          + 1s
        </button>
        <button title="Stop preview" onclick={stop}><RotateCcw /></button>
      {/if}
    </div>
    {#if tab === "Scripts"}
      <ScriptPanel
        {sources}
        bind:active={scriptFile}
        change={changeScript}
        {logs}
        clear={() => (logs = [])}
        bindFields={storeFields}
        running={!!run || compiling}
      />
    {:else if tab === "Assets"}
      {#key sheetId}
        <div class="assets">
          {#if soundSheet}
            {#each soundSheet.regions.filter((r) => r.name
                .toLowerCase()
                .includes(search.trim().toLowerCase())) as region}
              <button
                class="soundRegion"
                draggable="true"
                aria-pressed={pickedAsset === region.name}
                title={"Drag sound " + region.name}
                ondragstart={(e) => {
                  e.dataTransfer?.setData("orbit-sound", soundSheet!.id);
                  e.dataTransfer?.setData("orbit-region", region.name);
                }}
                onclick={() => (pickedAsset = region.name)}
              >
                <div class="waveBox">
                  <Waveform
                    buffer={audioBank.get(soundSheet.id)!.buffer}
                    start={region.start}
                    end={region.end}
                  />
                  <small>
                    {region.loop ? "↻ " : ""}{(
                      region.end - region.start
                    ).toFixed(2)} s
                  </small>
                </div>
                <span class="assetBadge sound"><Volume2 /></span><span>
                  {region.name}
                </span>
              </button>
            {:else}<small>No matching sounds</small>{/each}
          {:else if bitmap}
            {#each glyphs(bitmap).filter((c) => c
                .toLowerCase()
                .includes(search.toLowerCase())) as c}
              <button
                class="glyphTile"
                aria-pressed={pickedAsset === c}
                title={"Drag character " + c}
                draggable="true"
                ondragstart={(e) => {
                  e.dataTransfer?.setData("orbit-font", bitmap!.id);
                  e.dataTransfer?.setData("orbit-char", c);
                }}
                onclick={() => (pickedAsset = c)}
              >
                <div class="frameBox">
                  <canvas class="thumb" {@attach fontPreview(bitmap, c)}
                  ></canvas>
                </div>
                {@render badge("font")}<span>{c}</span>
              </button>
            {:else}<small>No matching glyphs</small>{/each}
          {:else if sheet}
            {#each visibleFrames as f (f.name)}
              <button
                class="frameTile"
                aria-pressed={selectedFrames.includes(f.name)}
                title={f.name +
                  " · " +
                  f.width +
                  " × " +
                  f.height +
                  " · Ctrl/Shift to select · Right-click to animate"}
                draggable="true"
                ondragstart={(e) => {
                  e.dataTransfer?.setData("asset", sheet!.id);
                  e.dataTransfer?.setData("orbit-frame", f.name);
                }}
                onclick={(e) => pickFrame(e, f.name)}
                oncontextmenu={(e) => {
                  e.preventDefault();
                  if (!selectedFrames.includes(f.name))
                    selectedFrames = [f.name];
                  createSequence();
                }}
              >
                <div class="frameBox">
                  <canvas class="thumb" {@attach thumbnail(sheet.id, f)}
                  ></canvas>
                </div>
                {@render badge("image")}<span>{f.name}</span>
              </button>
            {:else}<small>No matching frames</small>{/each}
          {:else}
            {#each s.sounds ?? [] as asset}
              <button
                class="soundTile"
                draggable={!asset.map}
                ondragstart={(e) => {
                  if (asset.map) {
                    e.preventDefault();
                    return;
                  }
                  e.dataTransfer?.setData("orbit-sound", asset.id);
                  e.dataTransfer?.setData(
                    "orbit-region",
                    asset.regions[0].name,
                  );
                }}
                title={(asset.map
                  ? "Double-click to open audio sprite "
                  : "Drag sound ") + asset.name}
                aria-pressed={pickedAsset === asset.id}
                onclick={() => (pickedAsset = asset.id)}
                ondblclick={() => {
                  if (asset.map) browseSheet(asset.id);
                }}
                onkeydown={(e) => {
                  if (e.key === "Enter" && asset.map) {
                    e.preventDefault();
                    browseSheet(asset.id);
                  }
                }}
              >
                <div class="waveBox">
                  <Waveform buffer={audioBank.get(asset.id)!.buffer} /><small>
                    {asset.map
                      ? asset.regions.length + " cues"
                      : asset.duration.toFixed(2) + " s"}
                  </small>
                </div>
                <span class="assetBadge sound">
                  {#if asset.map}<Grid2X2 />{:else}<Volume2 />{/if}
                </span><span>
                  {asset.name}
                </span>
              </button>
            {/each}
            {#each s.assets as a}
              {#if a.frames}
                <button
                  class="atlasTile"
                  title={"Double-click to open atlas " + a.name}
                  aria-pressed={pickedAsset === a.id}
                  onclick={() => (pickedAsset = a.id)}
                  ondblclick={() => browseSheet(a.id)}
                  onkeydown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      browseSheet(a.id);
                    }
                  }}
                >
                  <img
                    draggable="false"
                    src={imagesById.get(a.id)}
                    alt=""
                  /><small>
                    ▦ {a.frames.length}
                  </small>{@render badge("sheet")}<span>{a.name}</span>
                </button>
              {:else}
                <button
                  aria-pressed={pickedAsset === a.id}
                  title={"Drag onto scene · " + a.name}
                  draggable="true"
                  ondragstart={(e) => e.dataTransfer?.setData("asset", a.id)}
                  onclick={() => (pickedAsset = a.id)}
                >
                  <img
                    draggable="false"
                    src={imagesById.get(a.id)}
                    alt=""
                  />{@render badge(a.spine ? "spine" : "image")}<span>
                    {a.name}
                  </span>
                </button>
              {/if}{/each}
            {#each s.fonts ?? [] as font}
              <button
                class="fontTile"
                aria-pressed={pickedAsset === font.id}
                title={(font.page
                  ? "Double-click to open bitmap font "
                  : "Drag text with ") + font.name}
                draggable="true"
                ondragstart={(e) =>
                  e.dataTransfer?.setData("orbit-font", font.id)}
                onclick={() => (pickedAsset = font.id)}
                ondblclick={() => {
                  if (font.page) browseSheet(font.id);
                }}
                onkeydown={(e) => {
                  if (e.key === "Enter" && font.page) {
                    e.preventDefault();
                    browseSheet(font.id);
                  }
                }}
              >
                <div class="frameBox">
                  {#if font.page}<canvas
                      class="thumb"
                      {@attach fontPreview(font)}
                    ></canvas>{:else}<strong style:font-family={font.id}>
                      Aa
                    </strong>{/if}
                </div>
                {@render badge("font")}<span>
                  {font.name.replace(/^Paint Slot /, "")}
                </span>
              </button>
            {/each}
            <button class="import" onclick={() => files.click()}>
              <ImagePlus /> Browse
            </button>{/if}
        </div>{/key}
    {:else}
      <div class="timeline">
        {#if obj || s.sounds?.length}
          <div class="lanes">
            <div class="line">
              <strong>{obj?.name ?? "Scene audio"}</strong>
              <button
                class="lane ruler"
                aria-label="Scrub timeline"
                onpointerdown={scrub}
              >
                {#each Array(Math.ceil(span / step)) as _, j}
                  <small style:left={(100 * j * step) / span + "%"}>
                    {j * step}s
                  </small>
                {/each}
                <mark style:left={Math.min(1, time / span) * 100 + "%"}></mark>
              </button>
            </div>
            {#each s.audioClips ?? [] as clip, index}
              <div class={["line", { highlight: clip.id === soundId }]}>
                <div class="property">
                  <button
                    title={clip.muted ? "Unmute clip" : "Mute clip"}
                    onclick={() =>
                      saveSound({ ...clip, muted: !clip.muted }, false, true)}
                  >
                    {#if clip.muted}<VolumeX />{:else}<Volume2 />{/if}
                  </button>
                  <button
                    class="soundName"
                    title="Inspect sound"
                    onclick={() => selectSound(clip)}
                  >
                    #{index + 1} · {soundLabel(clip)}
                  </button>
                </div>
                <div class="lane">
                  <button
                    class="surface"
                    aria-label="Scrub audio"
                    onpointerdown={scrub}
                  ></button>
                  <button
                    class={["audioBlock", { muted: clip.muted }]}
                    title={"Edit sound " + clip.region}
                    style:left={(100 *
                      (audioDrag?.id === clip.id
                        ? audioDrag.start
                        : clip.start)) /
                      span +
                      "%"}
                    style:width={(100 * clipLength(s, clip)) / span + "%"}
                    onpointerdown={(e) => moveSound(e, clip)}
                    onclick={(e) => {
                      if (!suppressSoundClick || !e.detail)
                        soundDialog(
                          s.sounds!.find((a) => a.id === clip.asset),
                          clip,
                        );
                      suppressSoundClick = false;
                    }}
                  >
                    {clip.loop ? "↻ " : ""}{clip.region === "Full sound"
                      ? s.sounds!.find((a) => a.id === clip.asset)?.name
                      : clip.region} · {clip.speed}×
                  </button>
                  <mark style:left={Math.min(1, time / span) * 100 + "%"}
                  ></mark>
                </div>
              </div>
            {/each}
            {#if obj}
              {#if obj.playback && live}
                {#each fxRows as { k, label, points }}
                  <div class="line fx">
                    <div class="property">
                      <button
                        class="fxAdd"
                        disabled={blocked(obj)}
                        title={"Add " + label.toLowerCase() + " key"}
                        onclick={() => editCue(k)}
                      >
                        <span>
                          {points.some(({ pos }) => pos === round(time))
                            ? "◆"
                            : "+"}
                        </span>{label}
                      </button>
                      <code>
                        {k === "name"
                          ? live.name
                          : k === "speed"
                            ? live.speed + "×"
                            : k === "skin"
                              ? live.skin
                              : (live.held ? "Ⅱ " : "") + (live.frame + 1)}
                      </code>
                    </div>
                    <div class="lane">
                      {#if k === "name"}
                        {#each fxBlocks as block, i}
                          <span
                            class={["fxBlock", { alt: i % 2 === 1 }]}
                            style:left={(100 * block.time) / span + "%"}
                            style:width={(100 * block.width) / span + "%"}
                          >
                            {block.name}
                            <small>
                              · {modes[
                                playbackMode(obj.playback, block.mode).value
                              ]}{(block.speed ?? block.clipSpeed)
                                ? " · " + (block.speed ?? block.clipSpeed) + "×"
                                : ""}
                            </small>
                          </span>
                        {/each}
                      {/if}
                      <button
                        class="surface"
                        disabled={blocked(obj)}
                        aria-label={"Scrub " + label.toLowerCase()}
                        title="Double-click or right-click to add a key"
                        onpointerdown={(e) => {
                          if (e.button === 0) scrub(e);
                        }}
                        ondblclick={(e) => editCue(k, atPointer(e))}
                        oncontextmenu={(e) => {
                          e.preventDefault();
                          editCue(k, atPointer(e));
                        }}
                      ></button>
                      {#each points as { c, pos }, i}
                        {#if k !== "name"}
                          <span
                            class="fxValue"
                            style:left={(100 * pos) / span + "%"}
                            style:width={(100 *
                              Math.max(0, (points[i + 1]?.pos ?? span) - pos)) /
                              span +
                              "%"}
                          >
                            {k === "speed"
                              ? c.speed + "×"
                              : k === "skin"
                                ? c.skin
                                : c.frame == null
                                  ? "Play"
                                  : "Hold " + (c.frame + 1)}
                          </span>
                        {/if}
                        <button
                          class={["keypoint", { picked: round(time) === pos }]}
                          disabled={blocked(obj)}
                          style:left={(100 * pos) / span + "%"}
                          title={"Edit " +
                            label.toLowerCase() +
                            " key " +
                            c.time}
                          onpointerdown={(e) => dragCue(e, k, c)}
                          oncontextmenu={(e) => {
                            e.preventDefault();
                            editCue(k, c.time);
                          }}
                          onkeydown={(e) => {
                            if (e.key === "Delete") {
                              e.stopPropagation();
                              e.preventDefault();
                              writeCue(k, c);
                            }
                          }}
                          onclick={(e) => {
                            if (!skipClick || !e.detail) editCue(k, c.time);
                            skipClick = false;
                          }}
                        >
                          ◆
                        </button>
                      {/each}
                      <mark
                        style:left={Math.min(100, (100 * time) / span) + "%"}
                      ></mark>
                    </div>
                  </div>
                {/each}
              {/if}
              {#each fields as f}
                <div class={["line", { highlight: field === f }]}>
                  <div class="property">
                    <button
                      title={"Add keyframe: " + names[f]}
                      disabled={blocked(obj)}
                      onclick={() => insert(f)}
                      class={[
                        "diamond",
                        {
                          lit: tracks
                            .get(f)
                            ?.some((k) => Math.abs(time - k.time) < 0.00001),
                        },
                      ]}
                    >
                      ◆
                    </button>
                    <button
                      onclick={() => {
                        field = f;
                        clipId = "";
                      }}
                    >
                      {names[f]}
                    </button>
                    <code>{+value(f).toFixed(2)}</code>
                  </div>
                  <div class="lane">
                    <button
                      class="surface"
                      aria-label={"Scrub " + names[f]}
                      onpointerdown={(e) => {
                        field = f;
                        scrub(e);
                      }}
                      ondblclick={(e) => insert(f, atPointer(e))}
                    ></button>
                    {#each tracks.get(f) ?? [] as k, j (k.id)}
                      {#if j > 0}
                        <button
                          class="segment"
                          title={"Incoming ease: " + k.ease}
                          style:left={(100 * tracks.get(f)![j - 1].time) /
                            span +
                            "%"}
                          style:width={(100 *
                            (k.time - tracks.get(f)![j - 1].time)) /
                            span +
                            "%"}
                          onclick={() => focusKey(f, k)}
                          ondblclick={(e) =>
                            insert(
                              f,
                              round(
                                tracks.get(f)![j - 1].time +
                                  ((k.time - tracks.get(f)![j - 1].time) *
                                    atPointer(e)) /
                                    span,
                              ),
                            )}
                        >
                          {k.ease === "none" ? "Linear" : k.ease}
                        </button>
                      {/if}
                    {/each}
                    <mark style:left={Math.min(1, time / span) * 100 + "%"}
                    ></mark>
                    {#each tracks.get(f) ?? [] as k (k.id)}
                      <button
                        class={["keypoint", { picked: k.id === clipId }]}
                        style:left={(100 * k.time) / span + "%"}
                        title={names[f] + " · " + k.time + "s · " + k.value}
                        aria-label={names[f] + " key " + k.time}
                        onpointerdown={(e) => slide(e, f, k)}
                        onclick={(e) => {
                          if (!e.detail) focusKey(f, k);
                        }}
                      >
                        ◆
                      </button>
                    {/each}
                  </div>
                </div>
              {/each}
            {/if}
          </div>
          {#if obj}<div class="keypanel">
              {#if current}
                <div class="keytitle">
                  ◆ {names[field]} <b></b><button
                    title="Delete keyframe"
                    disabled={blocked(obj)}
                    onclick={deleteKey}
                  >
                    <Trash2 />
                  </button>
                </div>
                <fieldset disabled={blocked(obj)}>
                  <div class="pair">
                    <label>
                      Time (s)<input
                        aria-label="Key time"
                        type="number"
                        min="0"
                        step=".01"
                        disabled={current.time === 0}
                        value={current.time}
                        onchange={(e) =>
                          modify({ time: e.currentTarget.valueAsNumber })}
                      />
                    </label>
                    <label>
                      Value<input
                        aria-label="Key value"
                        type="number"
                        step="any"
                        value={current.value}
                        onchange={(e) =>
                          modify({ value: e.currentTarget.valueAsNumber })}
                      />
                    </label>
                  </div>
                  {#if current.time > 0}
                    <label>
                      Ease in<select
                        aria-label="Incoming ease"
                        value={current.ease}
                        onchange={(e) =>
                          modify({ ease: e.currentTarget.value })}
                      >
                        {#each [...new Set( [...eases, current.ease] )] as ease}<option
                            value={ease}
                          >
                            {ease === "none" ? "Linear" : ease}
                          </option>{/each}
                      </select>
                    </label>
                    <svg
                      class="curve"
                      viewBox="0 0 140 56"
                      aria-label="Ease preview"
                    >
                      <path
                        d="M0 48 L140 10"
                        stroke="#475065"
                        stroke-dasharray="3 3"
                      /><polyline
                        points={curve(current.ease)}
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                      />
                    </svg>
                  {:else}<small>
                      Starting value · select the next key to edit easing.
                    </small>{/if}
                </fieldset>
              {:else}
                <div class="keytitle">◆ {names[field]}</div>
                <p>
                  Move the playhead and add a key. Select a diamond to edit its
                  value and easing.
                </p>
                <button
                  class="add"
                  disabled={blocked(obj)}
                  onclick={() => insert(field)}
                >
                  + Key at {time.toFixed(2)}s
                </button>
              {/if}
            </div>{/if}
        {:else}<p>
            Select a sprite in Hierarchy to animate its properties.
          </p>{/if}
      </div>
    {/if}
  </div>
</main>
<footer>
  <span>●</span>
  {#if saving}Saving… ·
  {:else if folder}{folder.handle.name} ·
  {/if}
  {opening
    ? "Opening project…"
    : compiling
      ? "Compiling TypeScript…"
      : run
        ? playing
          ? "Run"
          : "Run paused"
        : keyPose
          ? "Keyframe edit"
          : preview
            ? "Preview"
            : "Edit mode"}<b></b>PixiJS 8
  <i></i>
  WebGL <i></i> GSAP
</footer>
{#if audioDraft}
  <SoundClipModal
    assets={s.sounds!}
    clip={audioDraft}
    existing={!!s.audioClips?.some((c) => c.id === audioDraft?.id)}
    save={saveSound}
    cancel={() => (audioDraft = undefined)}
  />
{:else if question}
  <Modal
    title={question.title}
    danger
    action={question.action}
    cancel={() => question?.finish(false)}
    accept={() => question?.finish(true)}
  >
    {question.message}
    <p>{question.detail}</p>
  </Modal>
{:else if packOpen}
  <Modal
    title="Create sprite atlas"
    action={packing ? "Packing…" : "Pack " + picked.length + " images"}
    accept={createAtlas}
    cancel={() => (packOpen = false)}
    busy={packing}
    disabled={!picked.length || !sheetName.trim()}
  >
    <label>Name<input aria-label="Atlas name" bind:value={sheetName} /></label>
    <p>Choose source images. Original sprites stay unchanged.</p>
    <div class="packList">
      {#each s.assets.filter((a) => !a.frames && !a.spine) as a}
        <label>
          <input
            type="checkbox"
            checked={picked.includes(a.id)}
            onchange={(e) =>
              (picked = e.currentTarget.checked
                ? [...picked, a.id]
                : picked.filter((id) => id !== a.id))}
          /><img src={imagesById.get(a.id)} alt="" />{a.name}
        </label>
      {:else}<small>Import PNG or WebP images first.</small>{/each}
    </div>
    {#snippet extra()}
      <button
        onclick={() =>
          (picked = picked.length
            ? []
            : s.assets.filter((a) => !a.frames && !a.spine).map((a) => a.id))}
      >
        {picked.length ? "Clear" : "Select all"}
      </button>
    {/snippet}
  </Modal>
{/if}
{#if creating && sheet}
  <Modal
    title="Create AnimatedSprite"
    action="Create animation"
    disabled={!sequenceName.trim() ||
      Object.hasOwn(sheet.animations ?? {}, sequenceName.trim())}
    cancel={() => (creating = false)}
    accept={() => spawn(sequenceName.trim(), selectedFrames)}
  >
    <label>
      Name<input aria-label="Animation name" bind:value={sequenceName} />
    </label>
    <p>{selectedFrames.length} frames · {sheet.name}</p>
    {#if Object.hasOwn(sheet.animations ?? {}, sequenceName.trim())}<p>
        Name already in use.
      </p>{/if}
  </Modal>
{:else if editingCue && sourceAsset && draftState}
  <Modal
    title={cueLabels[channel] + " key"}
    action="Save key"
    cancel={() => (editingCue = false)}
    accept={() => writeCue(channel, cue, draftCue)}
    disabled={!!conflict ||
      !Number.isFinite(draftCue.time) ||
      draftCue.time < 0 ||
      (channel === "name" &&
        draftCue.clipSpeed !== undefined &&
        !(draftCue.clipSpeed > 0)) ||
      (channel === "speed" && !(draftCue.speed! > 0)) ||
      (channel === "frame" &&
        draftCue.frame != null &&
        draftCue.frame >= draftState.frames.length)}
  >
    <label>
      Time<input type="number" min="0" step=".01" bind:value={draftCue.time} />
    </label>
    {#if channel === "name"}
      <label>
        Animation<select aria-label="Key animation" bind:value={draftCue.name}>
          {#each Object.keys(sourceAsset.spine?.clips ?? sourceAsset.animations!) as name}<option>
              {name}
            </option>{/each}
        </select>
      </label>
      <label>
        Playback<select aria-label="Clip playback" bind:value={draftCue.mode}>
          <option value={undefined}>
            Use Inspector ({modes[playbackMode(obj!.playback!).value]})
          </option>
          {#each Object.entries(modes) as [value, label]}<option {value}>
              {label}
            </option>{/each}
        </select>
      </label>
      <label>
        Clip speed (×)<input
          type="number"
          min=".01"
          step=".05"
          placeholder="Use Speed track"
          aria-label="Clip speed"
          bind:value={draftCue.clipSpeed}
        />
      </label>
      {#if obj?.playback?.cues.some((c) => c.time === round(draftCue.time) && c.speed !== undefined)}
        <small>
          A Speed key at this time takes priority. Edit it on the Speed row.
        </small>
      {:else}<small>
          Clip speed applies until the next Speed or Animation key.
        </small>{/if}
    {:else if channel === "skin"}
      <label>
        Skin<select aria-label="Key skin" bind:value={draftCue.skin}>
          {#each sourceAsset.spine!.skins as skin}<option>{skin}</option>{/each}
        </select>
      </label>
    {:else if channel === "speed"}
      <label>
        Playback speed (×)<input
          aria-label="Key speed"
          type="number"
          min=".01"
          step=".01"
          bind:value={draftCue.speed}
        />
      </label>
    {:else}
      <label>
        Frame · {draftState.name}<select
          aria-label="Key frame"
          bind:value={draftCue.frame}
        >
          <option value={null}>Play sequence</option>
          {#each draftState.frames as frame, index}<option value={index}>
              Hold {index + 1} · {frame}
            </option>{/each}
        </select>
      </label>
      <div class="framePicker">
        {#each draftState.frames as frame, i}
          <button
            type="button"
            title={"Hold frame " + (i + 1)}
            class={{ chosen: draftCue.frame === i }}
            onclick={() => (draftCue.frame = i)}
          >
            <canvas
              {@attach thumbnail(
                sourceAsset.id,
                sourceAsset.frames!.find((f) => f.name === frame)!,
              )}
            ></canvas>{i + 1}
          </button>
        {/each}
      </div>
    {/if}
    {#if conflict}<p>
        There's already a {cueLabels[channel]} key here. Choose another time.
      </p>{/if}
    {#snippet extra()}
      {#if cue}
        <button type="button" onclick={() => writeCue(channel, cue)}>
          Delete key
        </button>
        <button type="button" onclick={duplicateCue}>Duplicate</button>
      {/if}
    {/snippet}
  </Modal>
{/if}
