<script lang="ts">
  import { Modal } from "@orbit/editor-ui";
  import { validTileDimensions } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const assets = editor.s.assets.filter((a) => !a.spine);
  let name = $state("Tilemap");
  let id = $state(assets.find((a) => a.id === editor.pickedAsset)?.id ?? "");
  let dimensions = $state({
    size: 32,
    height: 32,
    columns: Math.min(128, Math.ceil(editor.s.width / 32)),
    rows: Math.min(128, Math.ceil(editor.s.height / 32)),
    across: 1,
    down: 1,
  });
  const labels = {
    size: "Tile width (px)",
    height: "Tile height (px)",
    columns: "Map columns",
    rows: "Map rows",
    across: "Sheet columns",
    down: "Sheet rows",
  };
  const fields = ["size", "height", "columns", "rows"] as const;
  const slices = ["across", "down"] as const;
  const asset = $derived(assets.find((a) => a.id === id));
  const texture = $derived(editor.services.assets.textures.get(id));
  const error = $derived(
    !Number.isInteger(dimensions.height) || !validTileDimensions(dimensions)
      ? "Use whole numbers from 1 to 1024, up to 65,536 cells and 4,096 slices."
      : texture &&
          !asset?.frames &&
          (texture.width % dimensions.across ||
            texture.height % dimensions.down)
        ? "Sheet dimensions must divide evenly."
        : "",
  );
  function close() {
    editor.tiles.creating = false;
  }
</script>

<Modal
  title="Create tilemap"
  action="Create"
  cancel={close}
  disabled={!asset || !name.trim() || !!error}
  accept={() => editor.addTilemap(id, name, { ...dimensions })}
>
  <div class="config">
    <label>Tilemap name<input bind:value={name} /></label>
    <label>
      Tileset<select
        bind:value={id}
        onchange={() => {
          dimensions.across = dimensions.down = 1;
        }}
      >
        <option value="" disabled>Choose a tileset…</option>
        {#each assets as a}<option value={a.id}>{a.name}</option>{/each}
      </select>
    </label>
    <div class="preview">
      {#if asset && texture}
        {#if asset.frames}
          {#each asset.frames.slice(0, 6) as frame}<canvas
              {@attach editor.services.atlas.thumbnail(id, frame)}
            ></canvas>{/each}
        {:else}<img
            src={editor.services.assets.sources.get(id)}
            alt="Tileset preview"
          />{/if}
      {:else if !assets.length}<span>
          Import a PNG, WebP or sprite atlas in Assets first.
        </span>
      {:else}<span>Select an image or atlas to preview its tiles.</span>{/if}
    </div>
    {#if texture}<small>
        {texture.width} × {texture.height} px · {asset?.frames?.length ??
          dimensions.across * dimensions.down} tiles
      </small>{/if}
    <div class="fields">
      {#each [...fields, ...(asset && !asset.frames ? slices : [])] as key}
        <label>
          {labels[key]}<input
            type="number"
            min="1"
            max="1024"
            bind:value={dimensions[key]}
          />
        </label>
      {/each}
    </div>
    {#if error}<span role="alert">{error}</span>{:else}<small>
        Map · {dimensions.columns * dimensions.size} × {dimensions.rows *
          dimensions.height} px
      </small>{/if}
  </div>
</Modal>

<style>
  .config {
    display: grid;
    gap: 10px;
  }
  .fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 14px;
  }
  .config label {
    display: grid;
    gap: 4px;
    min-width: 0;
    font-size: 12px;
    justify-content: stretch;
  }
  .config input,
  .config select {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding: 7px;
    background: #141821;
    color: #e2e8f1;
    border: 1px solid #414957;
    border-radius: 5px;
  }
  .preview {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 84px;
    background: #141821;
    border: 1px solid #343c47;
    border-radius: 6px;
    color: #a7b3c5;
    font-size: 12px;
  }
  canvas,
  img {
    position: static;
    object-fit: contain;
    height: 74px;
    width: 14%;
    image-rendering: pixelated;
  }
  img {
    width: 100%;
  }
  small {
    color: #aab6c8;
    font-size: 12px;
  }
  [role="alert"] {
    color: #ffcd81;
    font-size: 12px;
  }
</style>
