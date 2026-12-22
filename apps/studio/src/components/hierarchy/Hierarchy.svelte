<script lang="ts">
  import { Folder, ChevronDown, ChevronUp } from "lucide-svelte";
  import HierarchyItem from "$components/hierarchy/HierarchyItem.svelte";
  import RenderLayers from "$components/hierarchy/RenderLayers.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<aside
  ondragover={editor.locateSlot}
  ondragleave={(e) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null))
      editor.slot = -1;
  }}
  ondrop={editor.dropRow}
>
  <div class="panelTabs">
    <button
      class={{ chosen: !editor.layerPanel }}
      onclick={() => (editor.layerPanel = false)}
    >
      Hierarchy
    </button><button
      class={{ chosen: editor.layerPanel }}
      onclick={() => (editor.layerPanel = true)}
    >
      Layers
    </button>
  </div>
  {#if editor.layerPanel}
    <RenderLayers />
  {:else}
    <button class="scene" onclick={editor.addTilemap}>
      + Add Tilemap
    </button><button class="scene" onclick={() => editor.select()}>
      <ChevronDown /><Folder />{editor.s.name}
    </button>
    {#each editor.rows as { item: i, depth }, index (i.id)}
      <HierarchyItem item={i} {depth} {index} />
    {/each}
    <div class="order">
      <button
        disabled={!editor.obj}
        title="Bring forward"
        onclick={() => editor.order(1)}
      >
        <ChevronUp />
      </button><button
        disabled={!editor.obj}
        title="Send backward"
        onclick={() => editor.order(-1)}
      >
        <ChevronDown />
      </button>{editor.s.items.length} objects
    </div>
  {/if}
</aside>
