<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<footer>
  <span>●</span>
  {#if editor.saving}Saving… ·
  {:else if editor.folder}{editor.folder.handle.name} ·
  {/if}
  {editor.opening
    ? "Opening project…"
    : editor.compiling
      ? "Compiling TypeScript…"
      : editor.run
        ? editor.playing
          ? "Run"
          : "Run paused"
        : editor.keyPose
          ? "Keyframe edit"
          : editor.preview
            ? "Preview"
            : "Edit mode"}<b></b>PixiJS 8
  <i></i>
  WebGL <i></i> GSAP
</footer>
