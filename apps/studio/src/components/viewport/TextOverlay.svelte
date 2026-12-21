<script lang="ts">
  import { world } from "$editor/scene";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.writing && editor.obj}
  <textarea
    class="stageText"
    style:font-family={editor.obj.bitmap ? undefined : editor.obj.font}
    aria-label="Edit on stage"
    style:left={world(editor.s, editor.obj.id).x * editor.z + "px"}
    style:top={world(editor.s, editor.obj.id).y * editor.z + "px"}
    bind:value={editor.draft}
    {@attach (el) => {
      el.focus();
      el.select();
    }}
    onblur={editor.finishWriting}
    onpointerdown={(e) => e.stopPropagation()}
    onkeydown={(e) => {
      if (e.key === "Escape") editor.writing = false;
      else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        editor.finishWriting();
      }
    }}></textarea>
{/if}

<style>
  .stageText {
    position: absolute;
    pointer-events: auto;
    transform: translate(-50%, -50%);
    width: 250px;
    z-index: 3;
    border-color: var(--mint);
  }
</style>
