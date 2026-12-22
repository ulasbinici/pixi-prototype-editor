<script lang="ts">
  import CameraProperties from "./CameraProperties.svelte";
  import { Accordion } from "@orbit/editor-ui";
  import { Trash2 } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<div class="panel">
  <Accordion title="Scene settings">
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
  </Accordion>
  <CameraProperties />
</div>
