<script lang="ts">
  import { Trash2, Download, Grid2X2, Plus } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";

  const editor = useEditor();
  const { glyphs, exportFont } = editor.services.assets;
  const { exportSheet } = editor.services.atlas;
</script>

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
      {editor.adding ? "Append" : "Animate"} ({editor.selectedFrames.length})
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
  <button title="Export atlas ZIP" onclick={() => exportSheet(editor.sheet!)}>
    <Download /> Atlas
  </button>
{:else}
  {#if editor.resource}
    <button
      class="removeAsset"
      title={"Remove " + editor.resource.name + " from Assets"}
      onclick={editor.removeAsset}
    >
      <Trash2 /> Remove
    </button>
  {/if}
  <button
    onclick={() => editor.importFonts()}
    title="Import TTF, OTF, WOFF or WOFF2"
  >
    Import font
  </button>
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

<style>
  .removeAsset:hover {
    color: #ff9696;
  }
</style>
