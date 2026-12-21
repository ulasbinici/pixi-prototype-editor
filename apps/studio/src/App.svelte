<script lang="ts">
  import { eases, curve, names, round, type Frame } from "./keyframes";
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
    Layers,
    Image as Picture,
    Plus,
    Trash2,
    Copy,
    Film,
    Folder,
    Move,
    FilePlus2,
    ZoomIn,
    ZoomOut,
    RotateCcw,
  } from "lucide-svelte";
  import { sprite } from "@orbit/core";
  import { world } from "./scene";
  import { shapes, type Scene } from "@orbit/core";
  import { clipLength } from "@orbit/core";
  import SoundClipModal from "./SoundClipModal.svelte";
  import { Waveform } from "@orbit/editor-ui";
  import { Volume2, VolumeX } from "lucide-svelte";
  import ScriptPanel from "./ScriptPanel.svelte";
  import { FileCode2 } from "lucide-svelte";
  import { folderPicker } from "./services/project/folder";
  import { playback, type Playback } from "@orbit/core";
  import { Modal } from "@orbit/editor-ui";
  import { modes, playbackMode } from "@orbit/core";
  import Inspector from "$components/inspector/Inspector.svelte";
  import Hierarchy from "$components/hierarchy/Hierarchy.svelte";
  import { createEditor } from "$editor/EditorContext.svelte";
  const editor = createEditor();
  const {
    sources: imagesById,
    glyphs,
    fontPreview,
    exportFont,
    audioBank,
  } = editor.services.assets;
  const { exportSheet, thumbnail } = editor.services.atlas;
  const { render, bounds } = editor.services.renderer;
  const { download, openProject } = editor.services.project;
</script>

<svelte:window
  onkeyup={(e) => {
    if (editor.playing) editor.run?.event("onKeyUp", "", e.key);
  }}
  onpointerdown={(e) => {
    if (editor.fileMenu.open && !editor.fileMenu.contains(e.target as Node))
      editor.fileMenu.open = false;
  }}
  onkeydown={editor.key}
  onpointermove={(e) => editor.drag?.(e)}
  onpointerup={(e) => {
    editor.scriptUp(e);
    editor.dropCue();
  }}
  onpointercancel={() => {
    editor.drag = undefined;
    editor.movingCue = undefined;
    editor.audioDrag = undefined;
  }}
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => e.preventDefault()}
/>
<header inert={editor.opening || !editor.ready}>
  <strong><Orbit size={23} /> Orbit</strong>
  <details class="fileMenu" bind:this={editor.fileMenu}>
    <summary>File ▾</summary>
    <div>
      <button disabled={editor.saving} onclick={editor.chooseFolder}>
        Open Project Folder…
      </button>
      <button
        disabled={editor.saving}
        onclick={() => {
          editor.fileMenu.open = false;
          editor.project.click();
        }}
      >
        Open Project ZIP…
      </button>
      {#if folderPicker}
        <button
          disabled={editor.saving}
          onclick={() => editor.saveFolder(true)}
        >
          Save Project to Folder…
        </button>
        {#if editor.folder}<button
            disabled={editor.saving}
            onclick={() => editor.saveFolder()}
          >
            Save · {editor.folder.handle.name}
          </button>{/if}
      {/if}
      <button
        onclick={() => {
          editor.fileMenu.open = false;
          editor.saveProject();
        }}
      >
        Download ZIP
      </button>
    </div>
  </details>
  <button
    title="New scene"
    disabled={!editor.ready}
    onclick={async () => {
      if (
        await editor.ask({
          title: "New scene",
          message: "Start a new scene?",
          detail: "Your current scene will stay in this project.",
          action: "Create scene",
        })
      )
        editor.addScene();
    }}
  >
    <FilePlus2 />
  </button>
  <button
    title="Open project folder (Ctrl+O)"
    disabled={editor.saving}
    onclick={editor.chooseFolder}
  >
    <FolderOpen />
  </button>
  <button
    title={editor.folder ? "Save project folder" : "Save project ZIP"}
    disabled={!editor.ready || editor.saving}
    onclick={editor.saveCurrent}
  >
    <Save />
  </button>
  <i></i>
  <button
    title="Undo"
    disabled={!editor.past.length}
    onclick={() => editor.undo()}
  >
    <Undo2 />
  </button>
  <button
    title="Redo"
    disabled={!editor.future.length}
    onclick={() => editor.undo(true)}
  >
    <Redo2 />
  </button>
  <div class="transport">
    <button
      class="mint"
      title="Play / Pause timeline"
      aria-pressed={editor.playing && !editor.solo && !editor.continuous}
      onclick={() => editor.toggle(false)}
    >
      {#if editor.playing && !editor.solo && !editor.continuous}<Pause
        />{:else}<Play fill="currentColor" />{/if}
    </button>
    <button
      class="forever"
      title="Play continuously / Pause"
      aria-pressed={editor.playing && editor.continuous}
      onclick={() => editor.toggle(true)}
    >
      {#if editor.playing && editor.continuous}<Pause />{:else}<Play
          fill="currentColor"
        />{/if}<Infinite />
    </button><button title="Stop" onclick={editor.stop}>
      <Square />
    </button><code>
      {editor.time.toFixed(2)} s
    </code>
  </div>
  <button class="export" onclick={() => download(editor.s, false)}>
    <Download /> Export JSON
  </button>
</header>
<input
  hidden
  type="file"
  accept=".zip"
  bind:this={editor.project}
  onchange={async (e) => {
    const f = e.currentTarget.files?.[0];
    editor.project.value = "";
    if (f) await editor.replaceProject(f.name, () => openProject(f));
  }}
/>
<input
  type="file"
  hidden
  webkitdirectory
  bind:this={editor.folderInput}
  onchange={(e) => {
    void editor.importDirectory(Array.from(e.currentTarget.files ?? []));
    editor.folderInput.value = "";
  }}
/>
<input
  hidden
  type="file"
  multiple
  accept=".mp3,.wav,.ogg,.m4a,.aac,.webm,.flac,image/png,image/webp,.atlas,.skel,.json,.ttf,.otf,.woff,.woff2,.fnt"
  bind:this={editor.files}
  onchange={(e) => {
    editor.importImages(
      [...(e.currentTarget.files ?? [])],
      editor.s.width / 2,
      editor.s.height / 2,
    );
    editor.files.value = "";
  }}
/>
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
  inert={editor.opening || !editor.ready}
  class={{
    animating: editor.tab === "Timeline",
    scripting: editor.tab === "Scripts",
  }}
>
  <nav>
    <button
      title="Select (V)"
      class={{ active: !editor.hand && editor.tool === "v" }}
      onclick={() => editor.setTool("v")}
    >
      <MousePointer2 />
    </button>
    <button
      title="Move (W)"
      class={{ active: !editor.hand && editor.tool === "w" }}
      onclick={() => editor.setTool("w")}
    >
      <Move />
    </button>
    <button
      title="Rotate (E)"
      class={{ active: !editor.hand && editor.tool === "e" }}
      onclick={() => editor.setTool("e")}
    >
      <RotateCcw />
    </button>
    <button
      title="Scale (R)"
      class={{ active: !editor.hand && editor.tool === "r" }}
      onclick={() => editor.setTool("r")}
    >
      <Scaling />
    </button><button
      title="Edit pivot (P)"
      class={{ active: !editor.hand && editor.tool === "p" }}
      onclick={() => editor.setTool("p")}
    >
      <Crosshair />
    </button>
    <button
      title="Pan"
      class={{ active: editor.hand }}
      onclick={() => (editor.hand = true)}
    >
      <Hand />
    </button>
    <hr />
    <button
      title="Add sound · select audio and optional sprite JSON"
      onclick={() => editor.files.click()}
    >
      <Volume2 />
    </button>
    <button
      title="Add Spine · select JSON or SKEL, atlas and textures"
      onclick={() => editor.files.click()}
    >
      <Bone />
    </button>
    <button title="Add sprite" onclick={() => editor.files.click()}>
      <ImagePlus />
    </button>
    <button
      title="Graphics"
      class={{ active: editor.shapeMenu || editor.tool === "draw" }}
      onclick={() => (editor.shapeMenu = !editor.shapeMenu)}
    >
      <Shapes />
    </button>
    {#if editor.shapeMenu}<div class="shapeMenu">
        {#each shapes as kind, j}<button
            onclick={() => {
              editor.shape = kind;
              editor.stop();
              editor.select();
              editor.setTool("draw");
              editor.shapeMenu = false;
            }}
          >
            {["▭", "▢", "○", "⬭", "⬡", "☆", "╱"][j]}
            {kind}
          </button>{/each}
      </div>{/if}
    <button title="Add text" onclick={() => editor.addText()}><Type /></button>
    <button title="Add bitmap text" onclick={editor.addBitmapText}>
      <LetterText />
    </button>
    <button title="New container" onclick={() => editor.createGroup(true)}>
      <FolderPlus />
    </button>
    <button
      title="Group (Ctrl+G)"
      disabled={!editor.obj}
      onclick={() => editor.createGroup()}
    >
      <Group />
    </button>
    <button
      title="Ungroup (Ctrl+Shift+G)"
      disabled={!editor.obj?.group}
      onclick={editor.dissolve}
    >
      <Ungroup />
    </button>
    <button title="Duplicate" disabled={!editor.obj} onclick={editor.duplicate}>
      <Copy />
    </button>
    <button
      title="Delete"
      disabled={!editor.activeSound &&
        (!editor.obj || editor.blocked(editor.obj))}
      onclick={editor.remove}
    >
      <Trash2 />
    </button>
  </nav>
  <Hierarchy />
  <section>
    <div class="bar">
      <button onclick={() => editor.select()}><Layers /> Scene</button>
      <select
        class="scenePicker"
        aria-label="Active scene"
        value={editor.activeScene}
        onchange={(e) =>
          editor.activate(editor.workspaces, e.currentTarget.selectedIndex)}
      >
        {#each editor.workspaces as w, i}<option value={i}>
            {i + 1} · {w.doc.name}
          </option>{/each}
      </select>
      <small>
        {editor.s.width} × {editor.s.height}
      </small><b></b>
      <button
        title="Focus selection (F)"
        disabled={!editor.obj}
        onclick={editor.focusSelected}
      >
        F
      </button>
      <button
        title="Snap to 64px grid"
        class={{ active: editor.snap }}
        onclick={() => {
          editor.snap = !editor.snap;
          if (editor.snap) editor.grid = true;
        }}
      >
        <Magnet />
      </button>
      <button
        title="Grid"
        class={{ active: editor.grid }}
        onclick={() => (editor.grid = !editor.grid)}
      >
        <Grid2X2 />
      </button><i></i>
      <button
        title="Zoom out"
        onclick={() => (editor.zoom = Math.max(0.1, editor.zoom / 1.2))}
      >
        <ZoomOut />
      </button>{Math.round(editor.z * 100)}%
      <button
        title="Zoom in"
        onclick={() => (editor.zoom = Math.min(6, editor.zoom * 1.2))}
      >
        <ZoomIn />
      </button><button title="Fit" onclick={editor.fit}><Maximize /></button>
    </div>
    <div
      role="application"
      class={[
        "viewport",
        { hand: editor.hand, drawing: editor.tool === "draw" },
      ]}
      bind:clientWidth={editor.vw}
      bind:clientHeight={editor.vh}
      onpointerdown={editor.pointer}
      onpointermove={(e) => {
        if (editor.run && editor.playing) editor.hover(editor.scriptHit(e));
      }}
      onpointerleave={() => editor.hover("")}
      ondblclick={editor.startWriting}
      onwheel={(e) =>
        (editor.zoom = Math.max(
          0.1,
          Math.min(6, editor.zoom * Math.exp(-e.deltaY * 0.001)),
        ))}
      ondrop={(e) => editor.drop(e, true)}
      ondragover={(e) => e.preventDefault()}
    >
      <div
        class="stage"
        bind:this={editor.stage}
        style:width={editor.s.width * editor.z + "px"}
        style:height={editor.s.height * editor.z + "px"}
        style:transform={"translate(" + editor.px + "px," + editor.py + "px)"}
      >
        <div class="host" bind:this={editor.host}></div>
        {#if editor.grid && !editor.preview}<div
            class="grid"
            style:background-size={64 * editor.z + "px " + 64 * editor.z + "px"}
          ></div>{/if}
        {#if editor.ready && !editor.playing && editor.s.audioClips?.length && !editor.hand}
          <div class="soundMarkers">
            <button
              class={[
                "soundMarker",
                { muted: editor.s.audioClips.every((c) => c.muted) },
              ]}
              aria-label={"Scene sounds (" + editor.s.audioClips.length + ")"}
              aria-pressed={!!editor.activeSound}
              title="Inspect scene sounds"
              onpointerdown={(e) => {
                if (e.button === 0) e.stopPropagation();
              }}
              onclick={() =>
                editor.selectSound(
                  editor.activeSound ?? editor.s.audioClips![0],
                )}
            >
              {#if editor.s.audioClips.every((c) => c.muted)}<VolumeX
                />{:else}<Volume2 />{/if}
              <small>{editor.s.audioClips.length}</small>
            </button>
          </div>
        {/if}
        {#if editor.ready && (!editor.preview || editor.timelineEdit)}
          {#each editor.outlines as o}
            <div
              class="bounds"
              style:left={o.left * editor.z + "px"}
              style:top={o.top * editor.z + "px"}
              style:width={Math.max(1, o.width * editor.z) + "px"}
              style:height={Math.max(1, o.height * editor.z) + "px"}
              style:transform={o.css}
            >
              {#if !editor.hand && !editor.blocked(o.i) && editor.chosen.length === 1 && (editor.tool === "r" || editor.tool === "v") && o.width && o.height}
                {#each editor.handles as h}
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
                      onpointerdown={(e) => editor.gesture(e, "e")}
                    >
                      ↻
                    </button>
                  {/if}
                  <button
                    class="scaleHandle"
                    aria-label={"Resize " + h.dir}
                    title={editor.keyPose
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
                      editor.keyPose
                        ? editor.gesture(e, "r")
                        : editor.resize(e, o.i, h)}
                  ></button>
                {/each}
              {:else}<em></em><em></em><em></em><em></em>{/if}
            </div>
          {/each}
          {#each editor.outlines as o}
            {#if !o.i.group}
              <div
                class={[
                  "anchorDot",
                  {
                    coincident:
                      !editor.hand &&
                      !editor.chosen.some(editor.blocked) &&
                      o === editor.outlines.at(-1) &&
                      editor.tool !== "v" &&
                      Math.hypot(o.anchor.x - o.w.x, o.anchor.y - o.w.y) *
                        editor.z <
                        14,
                  },
                ]}
                role="img"
                aria-label={"Anchor · " + o.i.name}
                style:left={o.anchor.x * editor.z + "px"}
                style:top={o.anchor.y * editor.z + "px"}
              ></div>
            {/if}
          {/each}
          {#if editor.outlines.length && !editor.hand && !editor.chosen.some(editor.blocked)}
            <div
              class="gizmo"
              style:left={editor.outlines.at(-1)!.w.x * editor.z + "px"}
              style:top={editor.outlines.at(-1)!.w.y * editor.z + "px"}
            >
              {#if editor.tool === "w"}
                <button
                  class="axisX"
                  title="Move X"
                  onpointerdown={(e) => editor.gesture(e, "x")}
                >
                  →
                </button>
                <button
                  class="axisY"
                  title="Move Y"
                  onpointerdown={(e) => editor.gesture(e, "y")}
                >
                  ↑
                </button>
              {:else if editor.tool === "e"}
                <button
                  class="ring"
                  title="Drag to rotate"
                  onpointerdown={(e) => editor.gesture(e, "e")}
                ></button>
              {/if}
              {#if !editor.keyPose && editor.chosen.length === 1 && (editor.tool === "r" || editor.tool === "p")}
                <button
                  class="pivot editPivot"
                  title="Drag pivot · Double-click to reset"
                  onpointerdown={(e) => editor.pivotDrag(e, editor.chosen[0])}
                  ondblclick={() => editor.setPivot(editor.chosen[0], 0, 0)}
                >
                  <Crosshair />
                </button>
              {:else if editor.tool !== "v" || editor.obj?.group}
                <button
                  class="pivot"
                  title="Move selection"
                  onpointerdown={(e) => editor.gesture(e, "w")}
                ></button>
              {/if}
            </div>
          {/if}
        {/if}
        {#if editor.writing && editor.obj}
          <textarea
            class="stageText"
            aria-label="Edit on stage"
            style:left={world(editor.s, editor.obj.id).x * editor.z + "px"}
            style:top={world(editor.s, editor.obj.id).y * editor.z + "px"}
            bind:value={editor.draft}
            {@attach (el) => {
              el.focus();
              el.select();
            }}
            onblur={editor.finishWriting}
            onpointerdown={(e) => e.stopPropagation()}
            onkeydown={(e) => {
              if (e.key === "Escape") editor.writing = false;
              else if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                editor.finishWriting();
              }
            }}></textarea>
        {/if}
        {#if !editor.s.items.length && !editor.s.audioClips?.length && editor.ready}<div
            class="empty"
          >
            Drop images or Spine files here
          </div>{/if}
      </div>
      {#if editor.tool === "draw"}<div class="notice">
          {editor.shape} · Drag to draw · Esc to cancel
        </div>{:else if editor.message}<div class="notice">
          {editor.message}
        </div>{/if}
    </div>
  </section>
  <Inspector />
  <div
    class="bottom"
    role="region"
    ondrop={(e) => editor.drop(e, false)}
    ondragover={(e) => e.preventDefault()}
  >
    <div class="tabs">
      <button
        class={{ chosen: editor.tab === "Assets" }}
        onclick={() => {
          editor.stop();
          editor.tab = "Assets";
        }}
      >
        <Folder /> Assets
      </button>
      <button
        class={{ chosen: editor.tab === "Timeline" }}
        onclick={() => (editor.tab = "Timeline")}
      >
        <Film /> Timeline
      </button>
      <button
        class={{ chosen: editor.tab === "Scripts" }}
        onclick={() => (editor.tab = "Scripts")}
      >
        <FileCode2 /> Scripts
      </button><b></b>
      {#if editor.tab === "Assets"}
        {#if editor.soundSheet}
          <button onclick={() => editor.browseSheet("")}>‹ All assets</button>
          <small>
            {editor.soundSheet.name} · {editor.soundSheet.regions.length} cues
          </small>
          <input
            class="sheetSearch"
            aria-label="Filter sounds"
            placeholder="Filter sounds"
            bind:value={editor.search}
          />
        {:else if editor.bitmap}
          <button onclick={() => editor.browseSheet("")}>‹ All assets</button>
          <small>{editor.bitmap.name} · {glyphs(editor.bitmap).length}</small>
          <input
            class="sheetSearch"
            placeholder="Filter glyphs"
            bind:value={editor.search}
          />
          <button
            title="Export bitmap font ZIP"
            onclick={() => exportFont(editor.bitmap!)}
          >
            <Download /> Font
          </button>
        {:else if editor.sheet}
          <button onclick={() => editor.browseSheet("")}>‹ All assets</button>
          <input
            class="sheetSearch"
            placeholder="Filter frames"
            bind:value={editor.search}
          />
          {#if editor.selectedFrames.length || editor.adding}
            <button
              class="mint"
              disabled={!editor.selectedFrames.length}
              onclick={() => {
                if (editor.adding && editor.obj?.playback) {
                  const name = editor.live?.name ?? editor.obj.playback.name;
                  editor.reorder(name, [
                    ...editor.sheet!.animations![name],
                    ...editor.selectedFrames,
                  ]);
                  editor.adding = false;
                  editor.selectedFrames = [];
                } else editor.createSequence();
              }}
            >
              {editor.adding ? "Append" : "Animate"} ({editor.selectedFrames
                .length})
            </button>
            <button
              onclick={() => {
                editor.adding = false;
                editor.selectedFrames = [];
              }}
            >
              Cancel
            </button>
          {:else if Object.keys(editor.sheet.animations ?? {}).length}
            <select
              class="seqSelect"
              aria-label="Add animation"
              onchange={(e) => {
                if (e.currentTarget.value) editor.spawn(e.currentTarget.value);
                e.currentTarget.value = "";
              }}
            >
              <option value="">+ Animation</option>
              {#each Object.keys(editor.sheet.animations ?? {}) as name}<option>
                  {name}
                </option>{/each}
            </select>
          {:else}<small>Ctrl / Shift + click</small>{/if}
          <button
            title="Export atlas ZIP"
            onclick={() => exportSheet(editor.sheet!)}
          >
            <Download /> Atlas
          </button>
        {:else}
          <button onclick={editor.packStart}><Grid2X2 /> Create atlas</button>
          <button
            title="Select atlas JSON and PNG or WebP together"
            onclick={() => editor.files.click()}
          >
            Import atlas
          </button>
        {/if}
        <button onclick={() => editor.files.click()}>
          <Plus /> Import
        </button>
      {:else if editor.tab === "Scripts"}
        <small>
          {editor.compiling
            ? "Compiling…"
            : editor.run
              ? "Run · Stop to edit"
              : "TypeScript · Run with ▶ ∞"}
        </small>
      {:else}
        <button
          title="Add audio clip"
          onclick={() => editor.soundDialog(editor.s.sounds?.[0])}
        >
          <Volume2 /> + Sound
        </button>
        <button
          aria-pressed={editor.autoKey}
          class="autoKey"
          title="Auto Key · record changed transforms on drag"
          onclick={() => (editor.autoKey = !editor.autoKey)}
        >
          ● Auto Key
        </button>
        <button
          title="Previous key"
          onclick={() =>
            editor.seek(
              editor.frameTimes
                .filter((t) => t < editor.time - 0.00001)
                .at(-1) ?? 0,
            )}
        >
          ◀
        </button>
        <input
          class="clock"
          aria-label="Playhead seconds"
          type="number"
          min="0"
          step=".01"
          value={+editor.time.toFixed(3)}
          onchange={(e) => {
            if (Number.isFinite(e.currentTarget.valueAsNumber)) {
              editor.length = Math.max(
                editor.length,
                Math.ceil(e.currentTarget.valueAsNumber),
              );
              editor.seek(e.currentTarget.valueAsNumber);
            }
          }}
        />
        <button
          title="Next key"
          onclick={() =>
            editor.seek(
              editor.frameTimes.find((t) => t > editor.time + 0.00001) ??
                editor.end,
            )}
        >
          ▶
        </button>
        <button
          title="Extend ruler by 1 second"
          onclick={() => (editor.length = editor.span + 1)}
        >
          + 1s
        </button>
        <button title="Stop preview" onclick={editor.stop}>
          <RotateCcw />
        </button>
      {/if}
    </div>
    {#if editor.tab === "Scripts"}
      <ScriptPanel
        sources={editor.sources}
        bind:active={editor.scriptFile}
        change={editor.changeScript}
        logs={editor.logs}
        clear={() => (editor.logs = [])}
        bindFields={editor.storeFields}
        running={!!editor.run || editor.compiling}
      />
    {:else if editor.tab === "Assets"}
      {#key editor.sheetId}
        <div class="assets">
          {#if editor.soundSheet}
            {#each editor.soundSheet.regions.filter((r) => r.name
                .toLowerCase()
                .includes(editor.search.trim().toLowerCase())) as region}
              <button
                class="soundRegion"
                draggable="true"
                aria-pressed={editor.pickedAsset === region.name}
                title={"Drag sound " + region.name}
                ondragstart={(e) => {
                  e.dataTransfer?.setData("orbit-sound", editor.soundSheet!.id);
                  e.dataTransfer?.setData("orbit-region", region.name);
                }}
                onclick={() => (editor.pickedAsset = region.name)}
              >
                <div class="waveBox">
                  <Waveform
                    buffer={audioBank.get(editor.soundSheet.id)!.buffer}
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
          {:else if editor.bitmap}
            {#each glyphs(editor.bitmap).filter((c) => c
                .toLowerCase()
                .includes(editor.search.toLowerCase())) as c}
              <button
                class="glyphTile"
                aria-pressed={editor.pickedAsset === c}
                title={"Drag character " + c}
                draggable="true"
                ondragstart={(e) => {
                  e.dataTransfer?.setData("orbit-font", editor.bitmap!.id);
                  e.dataTransfer?.setData("orbit-char", c);
                }}
                onclick={() => (editor.pickedAsset = c)}
              >
                <div class="frameBox">
                  <canvas class="thumb" {@attach fontPreview(editor.bitmap, c)}
                  ></canvas>
                </div>
                {@render badge("font")}<span>{c}</span>
              </button>
            {:else}<small>No matching glyphs</small>{/each}
          {:else if editor.sheet}
            {#each editor.visibleFrames as f (f.name)}
              <button
                class="frameTile"
                aria-pressed={editor.selectedFrames.includes(f.name)}
                title={f.name +
                  " · " +
                  f.width +
                  " × " +
                  f.height +
                  " · Ctrl/Shift to select · Right-click to animate"}
                draggable="true"
                ondragstart={(e) => {
                  e.dataTransfer?.setData("asset", editor.sheet!.id);
                  e.dataTransfer?.setData("orbit-frame", f.name);
                }}
                onclick={(e) => editor.pickFrame(e, f.name)}
                oncontextmenu={(e) => {
                  e.preventDefault();
                  if (!editor.selectedFrames.includes(f.name))
                    editor.selectedFrames = [f.name];
                  editor.createSequence();
                }}
              >
                <div class="frameBox">
                  <canvas class="thumb" {@attach thumbnail(editor.sheet.id, f)}
                  ></canvas>
                </div>
                {@render badge("image")}<span>{f.name}</span>
              </button>
            {:else}<small>No matching frames</small>{/each}
          {:else}
            {#each editor.s.sounds ?? [] as asset}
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
                aria-pressed={editor.pickedAsset === asset.id}
                onclick={() => (editor.pickedAsset = asset.id)}
                ondblclick={() => {
                  if (asset.map) editor.browseSheet(asset.id);
                }}
                onkeydown={(e) => {
                  if (e.key === "Enter" && asset.map) {
                    e.preventDefault();
                    editor.browseSheet(asset.id);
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
            {#each editor.s.assets as a}
              {#if a.frames}
                <button
                  class="atlasTile"
                  title={"Double-click to open atlas " + a.name}
                  aria-pressed={editor.pickedAsset === a.id}
                  onclick={() => (editor.pickedAsset = a.id)}
                  ondblclick={() => editor.browseSheet(a.id)}
                  onkeydown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      editor.browseSheet(a.id);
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
                  aria-pressed={editor.pickedAsset === a.id}
                  title={"Drag onto scene · " + a.name}
                  draggable="true"
                  ondragstart={(e) => e.dataTransfer?.setData("asset", a.id)}
                  onclick={() => (editor.pickedAsset = a.id)}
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
            {#each editor.s.fonts ?? [] as font}
              <button
                class="fontTile"
                aria-pressed={editor.pickedAsset === font.id}
                title={(font.page
                  ? "Double-click to open bitmap font "
                  : "Drag text with ") + font.name}
                draggable="true"
                ondragstart={(e) =>
                  e.dataTransfer?.setData("orbit-font", font.id)}
                onclick={() => (editor.pickedAsset = font.id)}
                ondblclick={() => {
                  if (font.page) editor.browseSheet(font.id);
                }}
                onkeydown={(e) => {
                  if (e.key === "Enter" && font.page) {
                    e.preventDefault();
                    editor.browseSheet(font.id);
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
                  {font.name}
                </span>
              </button>
            {/each}
            <button class="import" onclick={() => editor.files.click()}>
              <ImagePlus /> Browse
            </button>{/if}
        </div>{/key}
    {:else}
      <div class="timeline">
        {#if editor.obj || editor.s.sounds?.length}
          <div class="lanes">
            <div class="line">
              <strong>{editor.obj?.name ?? "Scene audio"}</strong>
              <button
                class="lane ruler"
                aria-label="Scrub timeline"
                onpointerdown={editor.scrub}
              >
                {#each Array(Math.ceil(editor.span / editor.step)) as _, j}
                  <small
                    style:left={(100 * j * editor.step) / editor.span + "%"}
                  >
                    {j * editor.step}s
                  </small>
                {/each}
                <mark
                  style:left={Math.min(1, editor.time / editor.span) * 100 +
                    "%"}
                ></mark>
              </button>
            </div>
            {#each editor.s.audioClips ?? [] as clip, index}
              <div class={["line", { highlight: clip.id === editor.soundId }]}>
                <div class="property">
                  <button
                    title={clip.muted ? "Unmute clip" : "Mute clip"}
                    onclick={() =>
                      editor.saveSound(
                        { ...clip, muted: !clip.muted },
                        false,
                        true,
                      )}
                  >
                    {#if clip.muted}<VolumeX />{:else}<Volume2 />{/if}
                  </button>
                  <button
                    class="soundName"
                    title="Inspect sound"
                    onclick={() => editor.selectSound(clip)}
                  >
                    #{index + 1} · {editor.soundLabel(clip)}
                  </button>
                </div>
                <div class="lane">
                  <button
                    class="surface"
                    aria-label="Scrub audio"
                    onpointerdown={editor.scrub}
                  ></button>
                  <button
                    class={["audioBlock", { muted: clip.muted }]}
                    title={"Edit sound " + clip.region}
                    style:left={(100 *
                      (editor.audioDrag?.id === clip.id
                        ? editor.audioDrag.start
                        : clip.start)) /
                      editor.span +
                      "%"}
                    style:width={(100 * clipLength(editor.s, clip)) /
                      editor.span +
                      "%"}
                    onpointerdown={(e) => editor.moveSound(e, clip)}
                    onclick={(e) => {
                      if (!editor.suppressSoundClick || !e.detail)
                        editor.soundDialog(
                          editor.s.sounds!.find((a) => a.id === clip.asset),
                          clip,
                        );
                      editor.suppressSoundClick = false;
                    }}
                  >
                    {clip.loop ? "↻ " : ""}{clip.region === "Full sound"
                      ? editor.s.sounds!.find((a) => a.id === clip.asset)?.name
                      : clip.region} · {clip.speed}×
                  </button>
                  <mark
                    style:left={Math.min(1, editor.time / editor.span) * 100 +
                      "%"}
                  ></mark>
                </div>
              </div>
            {/each}
            {#if editor.obj}
              {#if editor.obj.playback && editor.live}
                {#each editor.fxRows as { k, label, points }}
                  <div class="line fx">
                    <div class="property">
                      <button
                        class="fxAdd"
                        disabled={editor.blocked(editor.obj)}
                        title={"Add " + label.toLowerCase() + " key"}
                        onclick={() => editor.editCue(k)}
                      >
                        <span>
                          {points.some(({ pos }) => pos === round(editor.time))
                            ? "◆"
                            : "+"}
                        </span>{label}
                      </button>
                      <code>
                        {k === "name"
                          ? editor.live.name
                          : k === "speed"
                            ? editor.live.speed + "×"
                            : k === "skin"
                              ? editor.live.skin
                              : (editor.live.held ? "Ⅱ " : "") +
                                (editor.live.frame + 1)}
                      </code>
                    </div>
                    <div class="lane">
                      {#if k === "name"}
                        {#each editor.fxBlocks as block, i}
                          <span
                            class={["fxBlock", { alt: i % 2 === 1 }]}
                            style:left={(100 * block.time) / editor.span + "%"}
                            style:width={(100 * block.width) / editor.span +
                              "%"}
                          >
                            {block.name}
                            <small>
                              · {modes[
                                playbackMode(editor.obj.playback, block.mode)
                                  .value
                              ]}{(block.speed ?? block.clipSpeed)
                                ? " · " + (block.speed ?? block.clipSpeed) + "×"
                                : ""}
                            </small>
                          </span>
                        {/each}
                      {/if}
                      <button
                        class="surface"
                        disabled={editor.blocked(editor.obj)}
                        aria-label={"Scrub " + label.toLowerCase()}
                        title="Double-click or right-click to add a key"
                        onpointerdown={(e) => {
                          if (e.button === 0) editor.scrub(e);
                        }}
                        ondblclick={(e) =>
                          editor.editCue(k, editor.atPointer(e))}
                        oncontextmenu={(e) => {
                          e.preventDefault();
                          editor.editCue(k, editor.atPointer(e));
                        }}
                      ></button>
                      {#each points as { c, pos }, i}
                        {#if k !== "name"}
                          <span
                            class="fxValue"
                            style:left={(100 * pos) / editor.span + "%"}
                            style:width={(100 *
                              Math.max(
                                0,
                                (points[i + 1]?.pos ?? editor.span) - pos,
                              )) /
                              editor.span +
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
                          class={[
                            "keypoint",
                            { picked: round(editor.time) === pos },
                          ]}
                          disabled={editor.blocked(editor.obj)}
                          style:left={(100 * pos) / editor.span + "%"}
                          title={"Edit " +
                            label.toLowerCase() +
                            " key " +
                            c.time}
                          onpointerdown={(e) => editor.dragCue(e, k, c)}
                          oncontextmenu={(e) => {
                            e.preventDefault();
                            editor.editCue(k, c.time);
                          }}
                          onkeydown={(e) => {
                            if (e.key === "Delete") {
                              e.stopPropagation();
                              e.preventDefault();
                              editor.writeCue(k, c);
                            }
                          }}
                          onclick={(e) => {
                            if (!editor.skipClick || !e.detail)
                              editor.editCue(k, c.time);
                            editor.skipClick = false;
                          }}
                        >
                          ◆
                        </button>
                      {/each}
                      <mark
                        style:left={Math.min(
                          100,
                          (100 * editor.time) / editor.span,
                        ) + "%"}
                      ></mark>
                    </div>
                  </div>
                {/each}
              {/if}
              {#each editor.fields as f}
                <div class={["line", { highlight: editor.field === f }]}>
                  <div class="property">
                    <button
                      title={"Add keyframe: " + names[f]}
                      disabled={editor.blocked(editor.obj)}
                      onclick={() => editor.insert(f)}
                      class={[
                        "diamond",
                        {
                          lit: editor.tracks
                            .get(f)
                            ?.some(
                              (k) => Math.abs(editor.time - k.time) < 0.00001,
                            ),
                        },
                      ]}
                    >
                      ◆
                    </button>
                    <button
                      onclick={() => {
                        editor.field = f;
                        editor.clipId = "";
                      }}
                    >
                      {names[f]}
                    </button>
                    <code>{+editor.value(f).toFixed(2)}</code>
                  </div>
                  <div class="lane">
                    <button
                      class="surface"
                      aria-label={"Scrub " + names[f]}
                      onpointerdown={(e) => {
                        editor.field = f;
                        editor.scrub(e);
                      }}
                      ondblclick={(e) => editor.insert(f, editor.atPointer(e))}
                    ></button>
                    {#each editor.tracks.get(f) ?? [] as k, j (k.id)}
                      {#if j > 0}
                        <button
                          class="segment"
                          title={"Incoming ease: " + k.ease}
                          style:left={(100 *
                            editor.tracks.get(f)![j - 1].time) /
                            editor.span +
                            "%"}
                          style:width={(100 *
                            (k.time - editor.tracks.get(f)![j - 1].time)) /
                            editor.span +
                            "%"}
                          onclick={() => editor.focusKey(f, k)}
                          ondblclick={(e) =>
                            editor.insert(
                              f,
                              round(
                                editor.tracks.get(f)![j - 1].time +
                                  ((k.time -
                                    editor.tracks.get(f)![j - 1].time) *
                                    editor.atPointer(e)) /
                                    editor.span,
                              ),
                            )}
                        >
                          {k.ease === "none" ? "Linear" : k.ease}
                        </button>
                      {/if}
                    {/each}
                    <mark
                      style:left={Math.min(1, editor.time / editor.span) * 100 +
                        "%"}
                    ></mark>
                    {#each editor.tracks.get(f) ?? [] as k (k.id)}
                      <button
                        class={["keypoint", { picked: k.id === editor.clipId }]}
                        style:left={(100 * k.time) / editor.span + "%"}
                        title={names[f] + " · " + k.time + "s · " + k.value}
                        aria-label={names[f] + " key " + k.time}
                        onpointerdown={(e) => editor.slide(e, f, k)}
                        onclick={(e) => {
                          if (!e.detail) editor.focusKey(f, k);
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
          {#if editor.obj}<div class="keypanel">
              {#if editor.current}
                <div class="keytitle">
                  ◆ {names[editor.field]} <b></b><button
                    title="Delete keyframe"
                    disabled={editor.blocked(editor.obj)}
                    onclick={editor.deleteKey}
                  >
                    <Trash2 />
                  </button>
                </div>
                <fieldset disabled={editor.blocked(editor.obj)}>
                  <div class="pair">
                    <label>
                      Time (s)<input
                        aria-label="Key time"
                        type="number"
                        min="0"
                        step=".01"
                        disabled={editor.current.time === 0}
                        value={editor.current.time}
                        onchange={(e) =>
                          editor.modify({
                            time: e.currentTarget.valueAsNumber,
                          })}
                      />
                    </label>
                    <label>
                      Value<input
                        aria-label="Key value"
                        type="number"
                        step="any"
                        value={editor.current.value}
                        onchange={(e) =>
                          editor.modify({
                            value: e.currentTarget.valueAsNumber,
                          })}
                      />
                    </label>
                  </div>
                  {#if editor.current.time > 0}
                    <label>
                      Ease in<select
                        aria-label="Incoming ease"
                        value={editor.current.ease}
                        onchange={(e) =>
                          editor.modify({ ease: e.currentTarget.value })}
                      >
                        {#each [...new Set( [...eases, editor.current.ease] )] as ease}<option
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
                        points={curve(editor.current.ease)}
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
                <div class="keytitle">◆ {names[editor.field]}</div>
                <p>
                  Move the playhead and add a key. Select a diamond to edit its
                  value and easing.
                </p>
                <button
                  class="add"
                  disabled={editor.blocked(editor.obj)}
                  onclick={() => editor.insert(editor.field)}
                >
                  + Key at {editor.time.toFixed(2)}s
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
  {#if editor.saving}Saving… ·
  {:else if editor.folder}{editor.folder.handle.name} ·
  {/if}
  {editor.opening
    ? "Opening project…"
    : editor.compiling
      ? "Compiling TypeScript…"
      : editor.run
        ? editor.playing
          ? "Run"
          : "Run paused"
        : editor.keyPose
          ? "Keyframe edit"
          : editor.preview
            ? "Preview"
            : "Edit mode"}<b></b>PixiJS 8
  <i></i>
  WebGL <i></i> GSAP
</footer>
{#if editor.audioDraft}
  <SoundClipModal
    assets={editor.s.sounds!}
    clip={editor.audioDraft}
    existing={!!editor.s.audioClips?.some(
      (c) => c.id === editor.audioDraft?.id,
    )}
    save={editor.saveSound}
    cancel={() => (editor.audioDraft = undefined)}
  />
{:else if editor.question}
  <Modal
    title={editor.question.title}
    danger
    action={editor.question.action}
    cancel={() => editor.question?.finish(false)}
    accept={() => editor.question?.finish(true)}
  >
    {editor.question.message}
    <p>{editor.question.detail}</p>
  </Modal>
{:else if editor.packOpen}
  <Modal
    title="Create sprite atlas"
    action={editor.packing
      ? "Packing…"
      : "Pack " + editor.picked.length + " images"}
    accept={editor.createAtlas}
    cancel={() => (editor.packOpen = false)}
    busy={editor.packing}
    disabled={!editor.picked.length || !editor.sheetName.trim()}
  >
    <label>
      Name<input aria-label="Atlas name" bind:value={editor.sheetName} />
    </label>
    <p>Choose source images. Original sprites stay unchanged.</p>
    <div class="packList">
      {#each editor.s.assets.filter((a) => !a.frames && !a.spine) as a}
        <label>
          <input
            type="checkbox"
            checked={editor.picked.includes(a.id)}
            onchange={(e) =>
              (editor.picked = e.currentTarget.checked
                ? [...editor.picked, a.id]
                : editor.picked.filter((id) => id !== a.id))}
          /><img src={imagesById.get(a.id)} alt="" />{a.name}
        </label>
      {:else}<small>Import PNG or WebP images first.</small>{/each}
    </div>
    {#snippet extra()}
      <button
        onclick={() =>
          (editor.picked = editor.picked.length
            ? []
            : editor.s.assets
                .filter((a) => !a.frames && !a.spine)
                .map((a) => a.id))}
      >
        {editor.picked.length ? "Clear" : "Select all"}
      </button>
    {/snippet}
  </Modal>
{/if}
{#if editor.creating && editor.sheet}
  <Modal
    title="Create AnimatedSprite"
    action="Create animation"
    disabled={!editor.sequenceName.trim() ||
      Object.hasOwn(editor.sheet.animations ?? {}, editor.sequenceName.trim())}
    cancel={() => (editor.creating = false)}
    accept={() =>
      editor.spawn(editor.sequenceName.trim(), editor.selectedFrames)}
  >
    <label>
      Name<input aria-label="Animation name" bind:value={editor.sequenceName} />
    </label>
    <p>{editor.selectedFrames.length} frames · {editor.sheet.name}</p>
    {#if Object.hasOwn(editor.sheet.animations ?? {}, editor.sequenceName.trim())}<p>
        Name already in use.
      </p>{/if}
  </Modal>
{:else if editor.editingCue && editor.sourceAsset && editor.draftState}
  <Modal
    title={editor.cueLabels[editor.channel] + " key"}
    action="Save key"
    cancel={() => (editor.editingCue = false)}
    accept={() => editor.writeCue(editor.channel, editor.cue, editor.draftCue)}
    disabled={!!editor.conflict ||
      !Number.isFinite(editor.draftCue.time) ||
      editor.draftCue.time < 0 ||
      (editor.channel === "name" &&
        editor.draftCue.clipSpeed !== undefined &&
        !(editor.draftCue.clipSpeed > 0)) ||
      (editor.channel === "speed" && !(editor.draftCue.speed! > 0)) ||
      (editor.channel === "frame" &&
        editor.draftCue.frame != null &&
        editor.draftCue.frame >= editor.draftState.frames.length)}
  >
    <label>
      Time<input
        type="number"
        min="0"
        step=".01"
        bind:value={editor.draftCue.time}
      />
    </label>
    {#if editor.channel === "name"}
      <label>
        Animation<select
          aria-label="Key animation"
          bind:value={editor.draftCue.name}
        >
          {#each Object.keys(editor.sourceAsset.spine?.clips ?? editor.sourceAsset.animations!) as name}<option>
              {name}
            </option>{/each}
        </select>
      </label>
      <label>
        Playback<select
          aria-label="Clip playback"
          bind:value={editor.draftCue.mode}
        >
          <option value={undefined}>
            Use Inspector ({modes[playbackMode(editor.obj!.playback!).value]})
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
          bind:value={editor.draftCue.clipSpeed}
        />
      </label>
      {#if editor.obj?.playback?.cues.some((c) => c.time === round(editor.draftCue.time) && c.speed !== undefined)}
        <small>
          A Speed key at this time takes priority. Edit it on the Speed row.
        </small>
      {:else}<small>
          Clip speed applies until the next Speed or Animation key.
        </small>{/if}
    {:else if editor.channel === "skin"}
      <label>
        Skin<select aria-label="Key skin" bind:value={editor.draftCue.skin}>
          {#each editor.sourceAsset.spine!.skins as skin}<option>
              {skin}
            </option>{/each}
        </select>
      </label>
    {:else if editor.channel === "speed"}
      <label>
        Playback speed (×)<input
          aria-label="Key speed"
          type="number"
          min=".01"
          step=".01"
          bind:value={editor.draftCue.speed}
        />
      </label>
    {:else}
      <label>
        Frame · {editor.draftState.name}<select
          aria-label="Key frame"
          bind:value={editor.draftCue.frame}
        >
          <option value={null}>Play sequence</option>
          {#each editor.draftState.frames as frame, index}<option value={index}>
              Hold {index + 1} · {frame}
            </option>{/each}
        </select>
      </label>
      <div class="framePicker">
        {#each editor.draftState.frames as frame, i}
          <button
            type="button"
            title={"Hold frame " + (i + 1)}
            class={{ chosen: editor.draftCue.frame === i }}
            onclick={() => (editor.draftCue.frame = i)}
          >
            <canvas
              {@attach thumbnail(
                editor.sourceAsset.id,
                editor.sourceAsset.frames!.find((f) => f.name === frame)!,
              )}
            ></canvas>{i + 1}
          </button>
        {/each}
      </div>
    {/if}
    {#if editor.conflict}<p>
        There's already a {editor.cueLabels[editor.channel]} key here. Choose another
        time.
      </p>{/if}
    {#snippet extra()}
      {#if editor.cue}
        <button
          type="button"
          onclick={() => editor.writeCue(editor.channel, editor.cue)}
        >
          Delete key
        </button>
        <button type="button" onclick={editor.duplicateCue}>Duplicate</button>
      {/if}
    {/snippet}
  </Modal>
{/if}
