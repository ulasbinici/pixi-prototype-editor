<script lang="ts">
  import { tick, untrack } from "svelte";
  import { ancestors } from "$editor/scene";
  import { ListCollapse, Folder, ChevronDown, ChevronUp } from "lucide-svelte";
  import HierarchyItem from "$components/hierarchy/HierarchyItem.svelte";
  import RenderLayers from "$components/hierarchy/RenderLayers.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let list = $state<HTMLDivElement>();
  $effect(() => {
    const id = editor.selected;
    // A canvas click can reselect the same object after the user scrolled away.
    void editor.revealRevision;
    if (!id || editor.layerPanel) return;
    untrack(() => {
      const item = editor.obj;
      if (!item) return;
      const parents = new Set(ancestors(editor.s, item).map((n) => n.id));
      if (editor.collapsed.some((key) => parents.has(key)))
        editor.collapsed = editor.collapsed.filter((key) => !parents.has(key));
    });
    let cancelled = false;
    tick().then(() => {
      if (cancelled || !list) return;
      const row = list.querySelector<HTMLElement>(
        '[data-object="' + CSS.escape(id) + '"]',
      );
      if (!row) return;
      const viewport = list.getBoundingClientRect(),
        bounds = row.getBoundingClientRect();
      if (bounds.top < viewport.top)
        list.scrollTop += bounds.top - viewport.top - 3;
      else if (bounds.bottom > viewport.bottom)
        list.scrollTop += bounds.bottom - viewport.bottom + 3;
    });
    return () => {
      cancelled = true;
    };
  });
  const groups = $derived(
    editor.s.items.filter((i) => i.group).map((i) => i.id),
  );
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
    <div class="sceneHeader">
      <button class="scene" onclick={() => editor.select()}>
        <ChevronDown /><Folder />{editor.s.name}
      </button>
      {#if groups.length}<button
          title={editor.collapsed.length
            ? "Expand all groups"
            : "Collapse all groups"}
          onclick={() =>
            (editor.collapsed = editor.collapsed.length ? [] : groups)}
        >
          <ListCollapse size={15} />
        </button>{/if}
    </div>
    <div class="hierarchyRows" bind:this={list}>
      {#each editor.rows as { item: i, depth }, index (i.id)}
        <HierarchyItem item={i} {depth} {index} />
      {/each}
    </div>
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

<style>
  .sceneHeader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-right: 6px;
  }
  .sceneHeader .scene {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
  }
  .hierarchyRows {
    overflow: auto;
    flex: 1;
    min-height: 0;
    overflow-anchor: none;
  }
</style>
