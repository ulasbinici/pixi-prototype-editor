<script lang="ts">
  import { round } from "$editor/keyframes";
  import TilemapModal from "./TilemapModal.svelte";
  import SoundClipModal from "$components/dialogs/SoundClipModal.svelte";
  import { playback } from "@orbit/core";
  import { Modal } from "$components/ui";
  import { modes, playbackMode } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const repair = editor.services.project.repair;
  const request = $derived(repair.request);
  let choices = $state<Record<string, File>>({});
  $effect(() => {
    if (!repair.request) choices = {};
  });
  const { sources: imagesById } = editor.services.assets;
  const { thumbnail } = editor.services.atlas;
</script>

{#if request}
  <Modal
    title="Relink missing files"
    action="Relink"
    disabled={request.paths.some((p) => !choices[p])}
    cancel={() => request?.finish()}
    accept={() => request?.finish(request.paths.map((p) => choices[p]))}
  >
    <p>Choose replacements. Save the project to restore the original paths.</p>
    <div style="max-height:45vh;overflow:auto">
      {#each request.paths as path}
        <label style="display:grid;gap:6px;padding:8px;overflow-wrap:anywhere">
          {path}
          <input
            type="file"
            aria-label={"Replace " + path}
            accept={path.slice(path.lastIndexOf("."))}
            onchange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) choices[path] = file;
              else delete choices[path];
            }}
          />
        </label>
      {/each}
    </div>
  </Modal>
{:else if editor.audioDraft}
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
{:else if editor.tiles.creating}<TilemapModal />{:else if editor.packOpen}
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
