<script lang="ts">
  import { round, type Frame } from "./keyframes";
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
  import { shapes } from "@orbit/core";
  import SoundClipModal from "./SoundClipModal.svelte";
  import { Volume2 } from "lucide-svelte";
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
  import Timeline from "$components/timeline/Timeline.svelte";
  import TimelineToolbar from "$components/timeline/TimelineToolbar.svelte";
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
        <TimelineToolbar />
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
      <Timeline />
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
