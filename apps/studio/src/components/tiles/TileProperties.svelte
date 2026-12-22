<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import { Accordion } from "@orbit/editor-ui";
  import type { Tilemap } from "@orbit/core";
  const editor = useEditor();
  const item = $derived(editor.obj!);
  const map = $derived(item.tilemap!);
  const fields = ["columns", "rows", "size"] as const;
  const slices = ["across", "down"] as const;
  const labels = {
    columns: "Map columns",
    rows: "Map rows",
    size: "Tile size (px)",
    across: "Sheet columns",
    down: "Sheet rows",
  };
  let warning = $state("");
  async function configure(change: Partial<Tilemap>, asset = item.asset) {
    const id = item.id,
      prev = map,
      next = { ...prev, ...change },
      source = editor.s.assets.find((a) => a.id === asset)!;
    const texture = editor.services.assets.textures.get(asset)!;
    warning = "";
    if (
      ![next.columns, next.rows, next.size, next.across, next.down].every(
        (n) => Number.isInteger(n) && n >= 1 && n <= 1024,
      ) ||
      next.columns * next.rows > 65536 ||
      next.across * next.down > 4096
    ) {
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
    const count = (m: Tilemap) => m.cells.filter((v) => v !== null).length;
    const lost = count(prev) - count(next);
    if (
      lost &&
      !(await editor.ask({
        title: "Change tilemap?",
        message: "Remove " + lost + " painted cells?",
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
        value={map[key]}
        onchange={(e) => {
          const v = e.currentTarget.valueAsNumber;
          e.currentTarget.value = String(map[key]);
          void configure({ [key]: v });
        }}
      />
    </label>
  {/each}
  {#if warning}<p role="alert">{warning}</p>{/if}
  <button class="add" onclick={() => editor.openTiles()}>
    Open tile palette
  </button>
</Accordion>

<style>
  select {
    max-width: 65%;
  }
  p {
    color: #ffbf78;
    font-size: 12px;
  }
</style>
