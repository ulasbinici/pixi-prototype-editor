<script lang="ts">
  import { Layers, Plus, Trash2, ChevronDown, ChevronUp } from "lucide-svelte";
  import { type Scene } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<h3>
  Render Layers <button
    title="New layer"
    onclick={() => editor.layerAction("", 1)}
  >
    <Plus />
  </button>
</h3>
{#each [...(editor.s.layers ?? [])].reverse() as layer}
  <div class="layerRow">
    <input
      aria-label="Layer name"
      value={layer.name}
      onchange={(e) =>
        editor.update(
          (d) =>
            (d.layers!.find((l) => l.id === layer.id)!.name =
              e.currentTarget.value.trim() || layer.name),
        )}
    />
    <button title="Raise layer" onclick={() => editor.layerAction(layer.id, 1)}>
      <ChevronUp />
    </button>
    <button
      title="Lower layer"
      onclick={() => editor.layerAction(layer.id, -1)}
    >
      <ChevronDown />
    </button>
    <button
      title="Delete layer"
      onclick={() => editor.layerAction(layer.id, 0)}
    >
      <Trash2 />
    </button>
  </div>
  {#each editor.s.items.filter((i) => i.layer === layer.id) as member}
    <button
      class={{ active: editor.selection.includes(member.id) }}
      onclick={(e) => editor.pick(member.id, e)}
    >
      {member.name}
    </button>
  {/each}
{/each}
<small class="hint">
  Layers draw above Scene. Assign objects in Inspector.
</small>
