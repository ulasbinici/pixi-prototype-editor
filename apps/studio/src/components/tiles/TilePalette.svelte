<script lang="ts">
  import { collisionKinds } from "@orbit/core";
  import { colors } from "./collision";
  import { tileTools } from "../../tools/tileStroke";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { thumbnail } = editor.services.atlas;
</script>

{#if editor.obj?.tilemap}
  <div class="tools">
    <select
      aria-label="Paint layer"
      value={editor.obj.id}
      onchange={(e) => {
        editor.select(e.currentTarget.value);
        editor.openTiles();
      }}
    >
      {#each editor.s.items.filter((i) => i.tilemap).reverse() as layer}<option
          value={layer.id}
        >
          {layer.name}{layer.locked
            ? " (locked)"
            : !layer.visible
              ? " (hidden)"
              : ""}
        </option>{/each}
    </select>
    <button
      aria-pressed={editor.tiles.collision}
      onclick={() => {
        editor.tiles.collision = !editor.tiles.collision;
        editor.tiles.selection = [];
      }}
    >
      Collision
    </button>
    {#each tileTools as tool}<button
        aria-pressed={editor.tiles.tool === tool}
        onclick={() => {
          editor.openTiles();
          editor.tiles.tool = tool;
          editor.tiles.selection = [];
        }}
      >
        {tool}
      </button>{/each}
    <button
      aria-pressed={editor.tiles.grid}
      onclick={() => (editor.tiles.grid = !editor.tiles.grid)}
    >
      Tile grid
    </button>
    {#if editor.tiles.selection.length}
      <button
        onclick={() =>
          editor.paintCells(editor.tiles.selection, editor.tileFrame)}
      >
        Paint {editor.tiles.selection.length}
      </button><button
        onclick={() => editor.paintCells(editor.tiles.selection, null)}
      >
        Clear cells
      </button><button onclick={() => (editor.tiles.selection = [])}>
        Deselect
      </button>
    {:else if editor.tiles.hover >= 0}
      <small>
        {editor.tiles.hover % editor.obj.tilemap.columns}, {Math.floor(
          editor.tiles.hover / editor.obj.tilemap.columns,
        )}
      </small>
    {/if}
  </div>
  {#if editor.tiles.collision}<div class="tools">
      {#each collisionKinds as kind}<button
          style:color={colors[kind]}
          aria-pressed={editor.tiles.kind === kind}
          onclick={() => {
            editor.tiles.kind = kind;
            if (editor.tiles.tool === "Eraser") editor.tiles.tool = "Brush";
          }}
        >
          {kind}
        </button>{/each}<small>Collision only · artwork stays unchanged</small>
    </div>{:else}<div class="palette">
      {#each editor.tileRegions as region (region.name)}
        <button
          title={region.name}
          aria-label={"Tile " + region.name}
          aria-pressed={editor.tileFrame === region.name}
          onclick={() => {
            editor.tiles.frame = region.name;
            if (editor.tiles.tool === "Eraser") editor.tiles.tool = "Brush";
          }}
        >
          <canvas {@attach thumbnail(editor.obj.asset, region)}></canvas><span>
            {region.name}
          </span>
        </button>
      {/each}
    </div>
  {/if}{:else}<p>Select a tilemap in Hierarchy or use Add Tilemap.</p>{/if}

<style>
  select {
    max-width: 160px;
  }
  .tools {
    align-items: center;
    flex-wrap: wrap;
    display: flex;
    gap: 5px;
    padding: 7px 12px 0;
  }
  .tools button {
    padding: 5px 10px;
  }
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
