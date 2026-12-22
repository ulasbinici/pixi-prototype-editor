<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import { Accordion } from "@orbit/editor-ui";
  import { validTileDimensions, type Tilemap } from "@orbit/core";
  const editor = useEditor();
  const item = $derived(editor.obj!);
  const map = $derived(item.tilemap!);
  const fields = ["columns", "rows", "size", "height"] as const;
  const slices = ["across", "down"] as const;
  const labels = {
    columns: "Map columns",
    rows: "Map rows",
    size: "Tile width (px)",
    height: "Tile height (px)",
    across: "Sheet columns",
    down: "Sheet rows",
  };
  let warning = $state("");
  async function configure(change: Partial<Tilemap>, asset = item.asset) {
    const id = item.id,
      prev = map,
      next = { ...prev, height: prev.height ?? prev.size, ...change },
      source = editor.s.assets.find((a) => a.id === asset)!;
    const texture = editor.services.assets.textures.get(asset)!;
    warning = "";
    if (!validTileDimensions(next)) {
      warning =
        "Use positive integers up to 1024, at most 65,536 cells and 4,096 tiles.";
      return;
    }
    if (
      !source.frames &&
      (texture.width % next.across || texture.height % next.down)
    ) {
      warning = "Sheet dimensions must divide evenly.";
      return;
    }
    const reset =
      asset !== item.asset ||
      prev.across !== next.across ||
      prev.down !== next.down;
    next.cells = Array.from(
      { length: next.columns * next.rows },
      (_, index) => {
        const x = index % next.columns,
          y = Math.floor(index / next.columns);
        return reset || x >= prev.columns || y >= prev.rows
          ? null
          : prev.cells[y * prev.columns + x];
      },
    );
    if (prev.collisions)
      next.collisions = next.cells.map((_, i) => {
        const x = i % next.columns,
          y = Math.floor(i / next.columns);
        return x < prev.columns && y < prev.rows
          ? prev.collisions![y * prev.columns + x]
          : null;
      });
    const count = (m: Tilemap) =>
      m.cells.filter(Boolean).length +
      (m.collisions?.filter(Boolean).length ?? 0);
    const lost = count(prev) - count(next);
    if (
      lost &&
      !(await editor.ask({
        title: "Change tilemap?",
        message: "Remove " + lost + " tile or collision entries?",
        detail: "You can undo this change.",
        action: "Apply",
      }))
    )
      return;
    editor.tiles.selection = [];
    editor.edit({ asset, tilemap: next }, id);
    if (reset) editor.tiles.frame = "";
  }
</script>

<Accordion title="Tilemap">
  <button
    class="add"
    onclick={() => {
      editor.openTiles();
      editor.tiles.collision = true;
    }}
  >
    Edit collisions ({map.collisions?.filter(Boolean).length ?? 0})
  </button>
  <label>
    Tileset<select
      value={item.asset}
      onchange={(e) => {
        const id = e.currentTarget.value;
        e.currentTarget.value = item.asset;
        void configure({ across: 1, down: 1 }, id);
      }}
    >
      {#each editor.s.assets.filter((a) => !a.spine) as a}<option value={a.id}>
          {a.name}
        </option>{/each}
    </select>
  </label>
  {#each [...fields, ...(editor.sourceAsset?.frames ? [] : slices)] as key}
    <label>
      {labels[key]}<input
        type="number"
        min="1"
        max="1024"
        value={map[key] ?? map.size}
        onchange={(e) => {
          const v = e.currentTarget.valueAsNumber;
          e.currentTarget.value = String(map[key] ?? map.size);
          void configure({ [key]: v });
        }}
      />
    </label>
  {/each}
  <label>
    Parallax X<input
      type="number"
      min="0"
      max="4"
      step="0.05"
      value={map.parallaxX ?? 1}
      onchange={(e) => configure({ parallaxX: e.currentTarget.valueAsNumber })}
    />
  </label>
  <label>
    Parallax Y<input
      type="number"
      min="0"
      max="4"
      step="0.05"
      value={map.parallaxY ?? 1}
      onchange={(e) => configure({ parallaxY: e.currentTarget.valueAsNumber })}
    />
  </label>
  <p class="help">
    0 stays fixed · 1 moves with the world · above 1 moves faster
  </p>
  <button class="add" onclick={editor.addTileLayer}>Add tile layer</button>
  {#if warning}<p role="alert">{warning}</p>{/if}
  <button
    class="add"
    onclick={() => {
      editor.tiles.collision = false;
      editor.openTiles();
    }}
  >
    Open tile palette
  </button>
</Accordion>

<style>
  .help {
    color: var(--dim);
  }
  select {
    max-width: 65%;
  }
  p {
    color: #ffbf78;
    font-size: 12px;
  }
</style>
