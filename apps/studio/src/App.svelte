<script lang="ts">
  import { curve, eases, names, round, type Frame } from "./keyframes";
  import {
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
    Trash2,
    Copy,
    Film,
    Folder,
    Move,
    FilePlus2,
    RotateCcw,
  } from "lucide-svelte";
  import { sprite } from "@orbit/core";
  import { shapes, type Scene } from "@orbit/core";
  import { clipLength } from "@orbit/core";
  import SoundClipModal from "./SoundClipModal.svelte";
  import { Volume2, VolumeX } from "lucide-svelte";
  import ScriptPanel from "$components/scripts/ScriptPanel.svelte";
  import { FileCode2 } from "lucide-svelte";
  import { folderPicker } from "./services/project/folder";
  import { playback, type Playback } from "@orbit/core";
  import { Modal } from "@orbit/editor-ui";
  import { modes, playbackMode } from "@orbit/core";
  import Inspector from "$components/inspector/Inspector.svelte";
  import Hierarchy from "$components/hierarchy/Hierarchy.svelte";
  import Viewport from "$components/viewport/Viewport.svelte";
  import AssetBrowser from "$components/assets/AssetBrowser.svelte";
  import AssetToolbar from "$components/assets/AssetToolbar.svelte";
  import { createEditor } from "$editor/EditorContext.svelte";
  const editor = createEditor();
  const { sources: imagesById } = editor.services.assets;
  const { thumbnail } = editor.services.atlas;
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
  <Viewport />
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
        <AssetToolbar />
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
      <AssetBrowser />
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
