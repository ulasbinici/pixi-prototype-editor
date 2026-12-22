<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<svelte:window
  onblur={() => editor.run?.event("clearKeys")}
  onkeyup={(e) => {
    if (editor.playing) editor.run?.event("onKeyUp", "", e.key);
  }}
  onpointerdown={(e) => {
    if (editor.fileMenu?.open && !editor.fileMenu.contains(e.target as Node))
      editor.fileMenu.open = false;
  }}
  onkeydown={editor.key}
  onpointermove={(e) => editor.drag?.(e)}
  onpointerup={(e) => {
    editor.scriptUp(e);
    editor.dropCue();
  }}
  onpointercancel={() => {
    editor.drag = undefined;
    editor.movingCue = undefined;
    editor.audioDrag = undefined;
  }}
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => e.preventDefault()}
/>
