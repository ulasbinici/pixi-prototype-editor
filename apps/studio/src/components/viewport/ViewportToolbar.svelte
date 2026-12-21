<script lang="ts">
  import {
    Magnet,
    Grid2X2,
    Maximize,
    Layers,
    ZoomIn,
    ZoomOut,
  } from "lucide-svelte";
  import { type Scene } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<div class="bar">
  <button onclick={() => editor.select()}><Layers /> Scene</button>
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
    title="Snap to 64px grid"
    class={{ active: editor.snap }}
    onclick={() => {
      editor.snap = !editor.snap;
      if (editor.snap) editor.grid = true;
    }}
  >
    <Magnet />
  </button>
  <button
    title="Grid"
    class={{ active: editor.grid }}
    onclick={() => (editor.grid = !editor.grid)}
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
</div>
