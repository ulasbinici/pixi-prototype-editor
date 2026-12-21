<script lang="ts">
  import { world } from "../../scene";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.writing && editor.obj}
  <textarea
    class="stageText"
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
