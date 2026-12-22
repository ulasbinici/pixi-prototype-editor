<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let panning = false,
    moved = false;
  function release() {
    if (!panning) return;
    editor.hand = false;
    panning = false;
  }
  function key(e: KeyboardEvent) {
    if (
      document.querySelector(".menus details[open],dialog[open]") ||
      e.defaultPrevented
    )
      return;
    if (
      e.code === "Space" &&
      !editor.playing &&
      !editor.editingScript &&
      !editor.hand &&
      editor.ready &&
      !(
        e.target instanceof Element &&
        e.target.closest("input,textarea,select,[contenteditable=true]")
      )
    ) {
      e.preventDefault();
      if (!e.repeat) {
        panning = true;
        moved = false;
        editor.hand = true;
      }
      return;
    }
    if (panning && e.code === "Space") {
      e.preventDefault();
      return;
    }
    editor.key(e);
  }
</script>

<svelte:window
  onblur={() => {
    release();
    editor.run?.event("clearKeys");
  }}
  onpointerdown={(e) => {
    if (panning && e.target instanceof Element && e.target.closest(".viewport"))
      moved = true;
  }}
  onkeyup={(e) => {
    if (e.code === "Space" && panning) {
      release();
      if (!moved) editor.toggle(false);
      return;
    }
    if (editor.playing) editor.run?.event("onKeyUp", "", e.key);
  }}
  onkeydown={key}
  onpointermove={(e) => editor.drag?.(e)}
  onpointerup={(e) => {
    editor.scriptUp(e);
    editor.dropCue();
  }}
  onpointercancel={() => {
    editor.marquee.clear();
    editor.drag = undefined;
    editor.movingCue = undefined;
    editor.audioDrag = undefined;
  }}
  ondragover={(e) => e.preventDefault()}
  ondrop={(e) => e.preventDefault()}
/>
