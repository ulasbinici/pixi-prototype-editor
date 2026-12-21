<script lang="ts">
  import AssetBadge from "$components/assets/AssetBadge.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { thumbnail } = editor.services.atlas;
</script>

{#if editor.sheet}
  {#each editor.visibleFrames as f (f.name)}
    <button
      class="frameTile"
      aria-pressed={editor.selectedFrames.includes(f.name)}
      title={f.name +
        " · " +
        f.width +
        " × " +
        f.height +
        " · Ctrl/Shift to select · Right-click to animate"}
      draggable="true"
      ondragstart={(e) => {
        e.dataTransfer?.setData("asset", editor.sheet!.id);
        e.dataTransfer?.setData("orbit-frame", f.name);
      }}
      onclick={(e) => editor.pickFrame(e, f.name)}
      oncontextmenu={(e) => {
        e.preventDefault();
        if (!editor.selectedFrames.includes(f.name))
          editor.selectedFrames = [f.name];
        editor.createSequence();
      }}
    >
      <div class="frameBox">
        <canvas class="thumb" {@attach thumbnail(editor.sheet.id, f)}></canvas>
      </div>
      <AssetBadge kind={"image"} /><span>{f.name}</span>
    </button>
  {:else}<small>No matching frames</small>{/each}
{/if}
