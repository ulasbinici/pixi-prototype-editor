<script lang="ts">
  import { cameraOf } from "@orbit/core";
  import {
    Type,
    Shapes,
    Bone,
    Eye,
    EyeOff,
    Lock,
    LockOpen,
    Image as Picture,
    Box,
    Folder,
    Grid2x2,
    Camera,
  } from "lucide-svelte";
  import { type Item } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let {
    item: i,
    depth,
    index,
  }: { item: Item; depth: number; index: number } = $props();
</script>

<div
  data-object={i.id}
  class={[
    "row",
    {
      active: editor.selection.includes(i.id),
      nest: editor.inside === i.id,
      before: editor.slot === index,
      after: editor.slot === editor.rows.length && index === editor.slot - 1,
    },
  ]}
  style:padding-left={depth * 12 + 3 + "px"}
>
  {#if i.group}<button
      title="Toggle container"
      onclick={() =>
        (editor.collapsed = editor.collapsed.includes(i.id)
          ? editor.collapsed.filter((n) => n !== i.id)
          : [...editor.collapsed, i.id])}
    >
      {editor.collapsed.includes(i.id) ? "▸" : "▾"}
    </button>{/if}
  <button
    class="name"
    draggable="true"
    ondragstart={(e) => {
      editor.moving = i.id;
      e.dataTransfer!.effectAllowed = "move";
      e.dataTransfer!.setData("application/x-orbit-item", i.id);
    }}
    ondragend={editor.endMove}
    onclick={(e) => editor.pick(i.id, e)}
    ondblclick={editor.focusSelected}
  >
    {#if i.prefab && i.group && !editor.s.items.find((n) => n.id === i.parent && n.prefab?.instance === i.prefab?.instance)}<Box
        color="#87baff"
      />{:else if i.tilemap}<Grid2x2 />{:else if cameraOf(i)}<Camera
        color={i.id === editor.s.activeCamera ? "#ffce70" : undefined}
      />{:else if i.group}<Folder
      />{:else if editor.s.assets.find((a) => a.id === i.asset)?.spine}<Bone
      />{:else if i.text !== undefined}<Type />{:else if i.shape}<Shapes
      />{:else}<Picture />{/if}<span>
      {i.name}
    </span>
  </button>
  <button title="Lock" onclick={() => editor.edit({ locked: !i.locked }, i.id)}>
    {#if i.locked}<Lock />{:else}<LockOpen />{/if}
  </button>
  <button
    title="Visibility"
    onclick={() => editor.edit({ visible: !i.visible }, i.id)}
  >
    {#if i.visible}<Eye />{:else}<EyeOff />{/if}
  </button>
</div>
