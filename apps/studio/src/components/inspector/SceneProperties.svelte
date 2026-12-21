<script lang="ts">
  import { Trash2 } from "lucide-svelte";
  import { type Scene } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<div class="panel">
  <h4>Scene settings</h4>
  {#if editor.slots.length > 1}<button onclick={editor.deleteScene}>
      <Trash2 /> Delete scene
    </button>{/if}
  <label>
    Name<input
      value={editor.s.name}
      onchange={(e) => editor.update((d) => (d.name = e.currentTarget.value))}
    />
  </label>
  {#each ["width", "height"] as k}
    <label>
      {k}<input
        type="number"
        value={editor.s[k as "width"]}
        onchange={(e) =>
          editor.update(
            (d) => (d[k as "width"] = e.currentTarget.valueAsNumber),
          )}
      />
    </label>
  {/each}
  <label>
    Background<input
      type="color"
      value={editor.s.background}
      onchange={(e) =>
        editor.update((d) => (d.background = e.currentTarget.value))}
    />
  </label>
</div>
