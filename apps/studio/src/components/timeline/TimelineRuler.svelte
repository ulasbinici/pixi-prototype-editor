<script lang="ts">
  import { type Scene } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<div class="line">
  <strong>{editor.obj?.name ?? "Scene audio"}</strong>
  <button
    class="lane ruler"
    aria-label="Scrub timeline"
    onpointerdown={editor.scrub}
  >
    {#each Array(Math.ceil(editor.span / editor.step)) as _, j}
      <small style:left={(100 * j * editor.step) / editor.span + "%"}>
        {j * editor.step}s
      </small>
    {/each}
    <mark style:left={Math.min(1, editor.time / editor.span) * 100 + "%"}
    ></mark>
  </button>
</div>
