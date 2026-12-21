<script lang="ts">
  import AssetBadge from "$components/assets/AssetBadge.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { glyphs, fontPreview } = editor.services.assets;
</script>

{#if editor.bitmap}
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
        <canvas class="thumb" {@attach fontPreview(editor.bitmap, c)}></canvas>
      </div>
      <AssetBadge kind={"font"} /><span>{c}</span>
    </button>
  {:else}<small>No matching glyphs</small>{/each}
{/if}
