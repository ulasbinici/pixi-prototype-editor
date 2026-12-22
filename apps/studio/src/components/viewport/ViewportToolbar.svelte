<script lang="ts">
  import {
    FileCode2,
    X,
    Magnet,
    Grid2X2,
    Maximize,
    Layers,
    ZoomIn,
    ZoomOut,
  } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const tiles = $derived(editor.panel === "Tiles" && editor.obj?.tilemap);
</script>

<div class="bar">
  <button
    class={{ chosen: !editor.editingScript }}
    title="Show scene"
    onclick={() => {
      if (editor.editingScript) editor.tab = "Assets";
      else editor.select();
    }}
  >
    <Layers /> Scene
  </button>
  {#each editor.editingScript ? editor.scriptTabs : editor.scriptTabs.filter((file) => file === editor.scriptFile) as file (file)}
    <div
      class={[
        "fileTab",
        { current: editor.editingScript && editor.scriptFile === file },
      ]}
    >
      <button
        class="codeTab"
        title={"Open in editor · " + file}
        disabled={!!editor.run || editor.playing}
        onclick={() => editor.showScript(file)}
      >
        <FileCode2 /><span>{file}</span>
      </button>
      <button
        class="closeTab"
        disabled={!!editor.run || editor.playing}
        title={"Close tab · " + file}
        onclick={() => editor.closeScript(file)}
      >
        <X />
      </button>
    </div>
  {/each}
  {#if editor.editingScript}
    <b></b><small>TypeScript</small>
  {:else}
    <select
      class="scenePicker"
      aria-label="Active scene"
      value={editor.activeScene}
      onchange={(e) =>
        editor.activate(editor.workspaces, e.currentTarget.selectedIndex)}
    >
      {#each editor.workspaces as w, i}<option value={i}>
          {i + 1} · {w.doc.name}
        </option>{/each}
    </select>
    <small>
      {editor.s.width} × {editor.s.height}
    </small><b></b>
    <button
      title="Focus selection (F)"
      disabled={!editor.obj}
      onclick={editor.focusSelected}
    >
      F
    </button>
    <button
      title="Frame all objects"
      aria-label="Frame all objects (Shift F)"
      onclick={editor.frameAll}
    >
      Frame All
    </button>
    {#if tiles}<small>
        Snap · {tiles.size} × {tiles.height ?? tiles.size}px
      </small>{:else}<button
        title={"Snap to grid · " +
          editor.preferences.grid.width +
          " × " +
          editor.preferences.grid.height}
        class={{ active: editor.snap }}
        onclick={() => {
          editor.snap = !editor.snap;
        }}
      >
        <Magnet />
      </button>{/if}
    <button
      title="Grid"
      class={{ active: tiles ? editor.tiles.grid : editor.grid }}
      onclick={() => {
        if (tiles) editor.tiles.grid = !editor.tiles.grid;
        else editor.grid = !editor.grid;
      }}
    >
      <Grid2X2 />
    </button><i></i>
    <button
      title="Zoom out"
      onclick={() => (editor.zoom = Math.max(0.1, editor.zoom / 1.2))}
    >
      <ZoomOut />
    </button>{Math.round(editor.z * 100)}%
    <button
      title="Zoom in"
      onclick={() => (editor.zoom = Math.min(6, editor.zoom * 1.2))}
    >
      <ZoomIn />
    </button><button title="Fit" onclick={editor.fit}><Maximize /></button>
  {/if}
</div>

<style>
  .bar {
    overflow-x: auto;
    scrollbar-width: thin;
    padding-inline: 6px;
  }
  .bar button.chosen {
    background: transparent;
    border-radius: 0;
    border-bottom: 2px solid var(--mint);
    height: 100%;
  }
  .scenePicker {
    min-width: 96px;
  }
  .fileTab {
    display: flex;
    align-items: center;
    height: 100%;
    border-bottom: 2px solid transparent;
  }
  .fileTab.current {
    border-bottom-color: var(--mint);
    background: #14171e;
  }
  .current .codeTab {
    color: var(--mint);
  }
  .closeTab {
    padding: 4px;
    margin-right: 4px;
  }
  .closeTab :global(svg) {
    width: 13px;
    height: 13px;
  }
  .codeTab span {
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .bar small {
    white-space: nowrap;
  }
</style>
