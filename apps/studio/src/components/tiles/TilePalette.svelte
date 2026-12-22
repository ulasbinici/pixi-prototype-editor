<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { thumbnail } = editor.services.atlas;
</script>

{#if editor.obj?.tilemap}
  <div class="palette">
    {#each editor.tileRegions as region (region.name)}
      <button
        title={region.name}
        aria-label={"Tile " + region.name}
        aria-pressed={editor.tileFrame === region.name}
        onclick={() => (editor.tiles.frame = region.name)}
      >
        <canvas {@attach thumbnail(editor.obj.asset, region)}></canvas><span>
          {region.name}
        </span>
      </button>
    {/each}
  </div>
{:else}<p>Select a tilemap in Hierarchy or use Add Tilemap.</p>{/if}

<style>
  .palette {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
    gap: 8px;
    padding: 12px;
    overflow: auto;
  }
  button {
    display: grid;
    justify-items: center;
    gap: 5px;
    min-width: 0;
    background: #13161d;
    border: 1px solid #333b46;
    padding: 6px;
    border-radius: 6px;
  }
  button[aria-pressed="true"] {
    border-color: #5eebc8;
    background: #1c383b;
    color: #72f6da;
  }
  canvas {
    position: static;
    width: 58px;
    height: 52px;
    object-fit: contain;
    image-rendering: pixelated;
  }
  span {
    font: 11px monospace;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  p {
    padding: 14px;
  }
</style>
