<script lang="ts">
  import {
    curve,
    eases,
    names,
    readTrack,
    writeTrack,
    sample,
    round,
    type Frame,
  } from "./keyframes";
  import { onMount } from "svelte";
  import {
    Orbit,
    FolderOpen,
    Save,
    Download,
    Undo2,
    Redo2,
    Play,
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
  import { check, fields, type Scene, type Item, type Field } from "./runtime";
  import {
    app,
    sources,
    refresh,
    render,
    register,
    hit,
    dimensions,
    download,
    readFile,
    openProject,
    prune,
  } from "./editor";

  let s = $state.raw(blank()),
    selected = $state.raw(""),
    ready = $state.raw(false),
    clipId = $state.raw(""),
    time = $state.raw(0),
    playing = $state.raw(false),
    preview = $state.raw(false);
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
  function stop() {
    playing = false;
    clipId = "";
    preview = false;
    time = 0;
  }
  function select(id = "") {
    selected = id;
    clipId = "";
    stop();
  }
  function install(doc: Scene) {
    length = 3;
    s = doc;
    select(s.items.at(-1)?.id);
    fit();
    past = [];
    future = [];
    tab = "Assets";
  }
  onMount(() => {
    let frame = 0,
      last = 0;
    function loop(now: number) {
      if (playing) {
        time = Math.min(end, time + (now - last) / 1000);
        if (time >= end) playing = false;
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
      install(data.s);
      ready = true;
      message = "";
      loop(performance.now());
    }
    init().catch((e) => (message = "Renderer: " + String(e)));
    return () => cancelAnimationFrame(frame);
  });
  const obj = $derived(s.items.find((i) => i.id === selected));
  const dims = $derived(obj ? dimensions(obj.asset) : [0, 0]);
  const z = $derived(
    Math.max(0.01, Math.min((vw - 70) / s.width, (vh - 70) / s.height)) * zoom,
  );
  const end = $derived(
    Math.max(0, ...s.clips.map((c) => c.start + c.duration)),
  );
  let field = $state<Field>("x");
  let length = $state(3);
  const span = $derived(Math.max(length, Math.ceil(end)));
  const tracks = $derived(
    new Map(fields.map((f) => [f, obj ? readTrack(s, obj, f) : []])),
  );
  const keys = $derived(tracks.get(field)!);
  const current = $derived(keys.find((k) => k.id === clipId));
  const frameTimes = $derived(
    [...new Set([...tracks.values()].flat().map((k) => k.time))].sort(
      (a, b) => a - b,
    ),
  );
  const step = $derived(span <= 5 ? 0.5 : span <= 10 ? 1 : Math.ceil(span / 8));
  function seek(t: number) {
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
    if (!obj || obj.locked) return;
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
      value: v ?? sample(list, at, obj[f]),
      ease: found?.ease ?? "none",
    };
    if (!list.length && at > 0)
      list.push({ id: "base-" + f, time: 0, value: obj[f], ease: "none" });
    if (found) list.splice(list.indexOf(found), 1);
    list.push(k);
    saveTrack(
      f,
      list.sort((a, b) => a.time - b.time),
    );
    focusKey(f, k);
  }
  function property(k: (typeof props)[number], n: number) {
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
    if (!current || obj?.locked) return;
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
    if (!current || obj?.locked) return;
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
    if (k.time === 0 || obj?.locked) return;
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
    if (ready) {
      refresh(s);
      prune(
        new Set(
          [...past, s, ...future].flatMap((d) => d.assets.map((a) => a.id)),
        ),
      );
    }
  });
  $effect(() => {
    if (ready && s) render(time);
  });
  function update(fn: (d: Scene) => void, record = true) {
    try {
      const next = structuredClone(s);
      fn(next);
      check(next);
      if (record) {
        past = [...past.slice(-49), s];
        future = [];
      }
      stop();
      s = next;
    } catch (e) {
      error(e);
    }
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
  function remove() {
    if (current && tab === "Timeline") {
      deleteKey();
      return;
    }
    if (!obj || obj.locked) return;
    update((d) => {
      d.items = d.items.filter((i) => i.id !== selected);
      d.clips = d.clips.filter((c) => c.target !== selected);
    });
    select();
  }
  function duplicate() {
    if (!obj) return;
    const copy = {
      ...obj,
      id: uid(),
      name: obj.name + " copy",
      x: obj.x + 24,
      y: obj.y + 24,
      locked: false,
    };
    update((d) => {
      d.items.push(copy);
      d.clips.push(
        ...d.clips
          .filter((c) => c.target === selected)
          .map((c) => ({ ...c, target: copy.id, id: uid() })),
      );
    });
    select(copy.id);
  }
  let moving = $state("");
  let slot = $state(-1);

  function order(delta: number) {
    const from = s.items.findIndex((i) => i.id === selected);
    const to = from + delta;
    if (from < 0 || to === from || to < 0 || to >= s.items.length) return;
    update((d) => {
      const [item] = d.items.splice(from, 1);
      d.items.splice(to, 0, item);
    });
  }

  function locateSlot(e: DragEvent) {
    if (!moving) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    const rows = (e.currentTarget as HTMLElement).querySelectorAll(".row");
    const index = Array.from(rows).findIndex((row) => {
      const rect = row.getBoundingClientRect();
      return e.clientY < rect.top + rect.height / 2;
    });
    slot = index < 0 ? rows.length : index;
  }

  function endMove() {
    moving = "";
    slot = -1;
  }

  function dropRow(e: DragEvent) {
    if (!moving) return;
    locateSlot(e);
    const from = s.items.findIndex((i) => i.id === moving);
    // Hierarchy lists the last Pixi child first. Remove the source before inserting.
    const boundary = s.items.length - slot;
    if (from >= 0) {
      select(moving);
      order(boundary - (from < boundary ? 1 : 0) - from);
    }
    endMove();
  }
  function place(asset: string, x = s.width / 2, y = s.height / 2) {
    const a = s.assets.find((a) => a.id === asset);
    if (!a) return;
    const i = sprite(
      asset,
      a.name.replace(/\.[^.]+$/, ""),
      Math.round(x),
      Math.round(y),
    );
    update((d) => d.items.push(i));
    select(i.id);
  }
  async function importImages(list: File[], x?: number, y?: number) {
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
    if (scene && dt.getData("asset")) place(dt.getData("asset"), x, y);
    else
      importImages(
        [...dt.files],
        scene ? Math.max(0, Math.min(s.width, x)) : undefined,
        Math.max(0, Math.min(s.height, y)),
      );
  }
  function pointer(e: PointerEvent) {
    if (!ready) return;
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
    if (e.button !== 0 || preview) return;
    const box = stage.getBoundingClientRect();
    const target = hit(s, (x - box.left) / z, (y - box.top) / z);
    select(target?.id);
    if (!target) return;
    let first = true;
    drag = (m) => {
      edit(
        {
          x: Math.round(target.x + (m.clientX - x) / z),
          y: Math.round(target.y + (m.clientY - y) / z),
        },
        target.id,
        first,
      );
      first = false;
    };
  }
  function toggle() {
    if (!end) {
      tab = "Timeline";
      notify("Add a keyframe after 0s");
      return;
    }
    if (playing) {
      playing = false;
      return;
    }
    if (time >= end) time = 0;
    clipId = "";
    preview = true;
    playing = true;
  }
  function key(e: KeyboardEvent) {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement
    )
      return;
    if (e.ctrlKey || e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === "z") undo(e.shiftKey);
      else if (k === "y") undo(true);
      else if (k === "d") duplicate();
      else if (k === "s") download(s, true);
      else return;
      e.preventDefault();
    } else if (e.code === "Space") {
      toggle();
      e.preventDefault();
    } else if (e.key === "Delete") remove();
    else if (e.key === "Escape") select();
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
  function number(k: (typeof props)[number], n: number) {
    return ["anchorX", "anchorY", "alpha"].includes(k)
      ? Math.min(1, Math.max(0, n))
      : k === "scale"
        ? Math.max(0.01, n)
        : n;
  }
</script>

<svelte:window
  onkeydown={key}
  onpointermove={(e) => drag?.(e)}
  onpointerup={() => (drag = undefined)}
  onpointercancel={() => (drag = undefined)}
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => e.preventDefault()}
/>
<header>
  <strong><Orbit size={23} /> Orbit</strong>
  <button
    title="New scene"
    onclick={() => {
      if (confirm("Start a new scene? Unsaved edits will be lost."))
        install(blank());
    }}
  >
    <FilePlus2 />
  </button>
  <button title="Open project ZIP" onclick={() => project.click()}>
    <FolderOpen />
  </button>
  <button title="Save project ZIP" onclick={() => download(s, true)}>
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
    <button class="mint" title="Play / Pause" onclick={toggle}>
      {#if playing}<Pause />{:else}<Play fill="currentColor" />{/if}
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
    if (f && confirm("Replace the current scene?"))
      try {
        install(await openProject(f));
      } catch (err) {
        error(err);
      }
  }}
/>
<input
  hidden
  type="file"
  multiple
  accept="image/png,image/webp"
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
<main class={{ animating: tab === "Timeline" }}>
  <nav>
    <button
      title="Select & move"
      class={{ active: !hand }}
      onclick={() => (hand = false)}
    >
      <MousePointer2 />
    </button>
    <button title="Pan" class={{ active: hand }} onclick={() => (hand = true)}>
      <Hand />
    </button>
    <hr />
    <button title="Add sprite" onclick={() => files.click()}>
      <ImagePlus />
    </button>
    <button title="Duplicate" disabled={!obj} onclick={duplicate}>
      <Copy />
    </button>
    <button title="Delete" disabled={!obj || obj.locked} onclick={remove}>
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
    <h3>
      <Layers /> Hierarchy
      <button title="Add image" onclick={() => files.click()}><Plus /></button>
    </h3>
    <button class="scene" onclick={() => select()}>
      <ChevronDown /><Folder />{s.name}
    </button>
    {#each [...s.items].reverse() as i, index (i.id)}
      <div
        class={[
          "row",
          {
            active: selected === i.id,
            before: slot === index,
            after: slot === s.items.length && index === slot - 1,
          },
        ]}
      >
        <button
          class="name"
          draggable="true"
          ondragstart={(e) => {
            moving = i.id;
            e.dataTransfer!.effectAllowed = "move";
            e.dataTransfer!.setData("application/x-orbit-item", i.id);
          }}
          ondragend={endMove}
          onclick={() => {
            const at = time;
            select(i.id);
            if (tab === "Timeline") seek(at);
          }}
        >
          <Picture /><span>{i.name}</span>
        </button>
        <button title="Lock" onclick={() => edit({ locked: !i.locked }, i.id)}>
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
  </aside>
  <section>
    <div class="bar">
      <button onclick={() => select()}><Layers /> Scene</button><small>
        {s.width} × {s.height}
      </small><b></b>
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
      class={["viewport", { hand }]}
      bind:clientWidth={vw}
      bind:clientHeight={vh}
      onpointerdown={pointer}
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
        {#if ready && obj && obj.visible && !preview}
          <div
            class="bounds"
            style:left={obj.x * z + "px"}
            style:top={obj.y * z + "px"}
            style:width={dims[0] * z * obj.scale + "px"}
            style:height={dims[1] * z * obj.scale + "px"}
            style:transform-origin={obj.anchorX * 100 +
              "% " +
              obj.anchorY * 100 +
              "%"}
            style:transform={"translate(" +
              -obj.anchorX * 100 +
              "%," +
              -obj.anchorY * 100 +
              "%) rotate(" +
              obj.rotation +
              "deg)"}
          >
            <em></em><em></em><em></em><em></em>
          </div>
        {/if}
        {#if !s.items.length && ready}<div class="empty">
            Drop PNG or WebP here
          </div>{/if}
      </div>
      {#if message}<div class="notice">{message}</div>{/if}
    </div>
  </section>

  <aside class="right">
    <h3><SlidersHorizontal /> Inspector</h3>
    {#if obj}
      <div class="panel">
        <div class="identity">
          <img src={sources.get(obj.asset)} alt="" /><input
            aria-label="Object name"
            value={obj.name}
            onchange={(e) => edit({ name: e.currentTarget.value })}
          />
        </div>
        <fieldset disabled={obj.locked}>
          <h4><Move /> Transform</h4>
          <div class="props">
            {#each props as k, j}
              {#if j < 6}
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
          <h4><Film /> Animation</h4>
          <button class="add" onclick={() => (tab = "Timeline")}>
            <Film /> Open timeline
          </button>
        </fieldset>
      </div>
    {:else}
      <div class="panel">
        <h4>Scene settings</h4>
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
      </button><b></b>
      {#if tab === "Assets"}<button onclick={() => files.click()}>
          <Plus /> Import
        </button>
      {:else}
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
    {#if tab === "Assets"}
      <div class="assets">
        {#each s.assets as a}
          <button
            title="Drag onto scene or click to add"
            draggable="true"
            ondragstart={(e) => e.dataTransfer?.setData("asset", a.id)}
            onclick={() => place(a.id)}
          >
            <img draggable="false" src={sources.get(a.id)} alt="" /><span>
              {a.name}
            </span>
          </button>
        {/each}
        <button class="import" onclick={() => files.click()}>
          <ImagePlus /> Browse
        </button>
      </div>
    {:else}
      <div class="timeline">
        {#if obj}
          <div class="lanes">
            <div class="line">
              <strong>{obj.name}</strong>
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
                <mark style:left={(time / span) * 100 + "%"}></mark>
              </button>
            </div>
            {#each fields as f}
              <div class={["line", { highlight: field === f }]}>
                <div class="property">
                  <button
                    title={"Add keyframe: " + names[f]}
                    disabled={obj.locked}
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
                        style:left={(100 * tracks.get(f)![j - 1].time) / span +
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
                  <mark style:left={(time / span) * 100 + "%"}></mark>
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
          </div>
          <div class="keypanel">
            {#if current}
              <div class="keytitle">
                ◆ {names[field]} <b></b><button
                  title="Delete keyframe"
                  disabled={obj.locked}
                  onclick={deleteKey}
                >
                  <Trash2 />
                </button>
              </div>
              <fieldset disabled={obj.locked}>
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
                      onchange={(e) => modify({ ease: e.currentTarget.value })}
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
                disabled={obj.locked}
                onclick={() => insert(field)}
              >
                + Key at {time.toFixed(2)}s
              </button>
            {/if}
          </div>
        {:else}<p>
            Select a sprite in Hierarchy to animate its properties.
          </p>{/if}
      </div>
    {/if}
  </div>
</main>
<footer>
  <span>●</span>
  {preview ? "Preview" : "Edit mode"}<b></b>PixiJS 8 <i></i> WebGL <i></i> GSAP
</footer>
