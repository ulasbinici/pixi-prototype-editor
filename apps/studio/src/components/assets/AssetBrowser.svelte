<script lang="ts">
  import { Box, ImagePlus } from "lucide-svelte";
  import AudioRegions from "$components/assets/AudioRegions.svelte";
  import BitmapGlyphs from "$components/assets/BitmapGlyphs.svelte";
  import AtlasFrames from "$components/assets/AtlasFrames.svelte";
  import AudioCards from "$components/assets/AudioCards.svelte";
  import ImageCards from "$components/assets/ImageCards.svelte";
  import FontCards from "$components/assets/FontCards.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let {
    match,
    children,
  }: {
    match: (kind: string, name: string, id: string) => boolean;
    children: import("svelte").Snippet;
  } = $props();
</script>

{#key editor.sheetId}
  <div class="assets">
    {#if editor.soundSheet}
      <AudioRegions />
    {:else if editor.bitmap}
      <BitmapGlyphs />
    {:else if editor.sheet}
      <AtlasFrames />
    {:else}
      {#each (editor.s.prefabs ?? []).filter( (p) => match("Prefabs", p.items.find((n) => !n.parent)?.name ?? "", p.id) ) as p}
        <button
          title={"Drag prefab onto scene · " +
            p.items.find((n) => !n.parent)!.name}
          draggable="true"
          data-file={p.id}
          aria-pressed={editor.pickedAsset === p.id}
          onclick={() => (editor.pickedAsset = p.id)}
          ondragstart={(e) => e.dataTransfer?.setData("orbit-prefab", p.id)}
        >
          <div
            class="frameBox prefabIcon"
            style="display:grid;place-items:center"
          >
            <Box size={28} color="#85baff" />
          </div>
          <span>
            {p.items.find((n) => !n.parent)!.name}
          </span>
        </button>
      {/each}
      <AudioCards {match} />
      <ImageCards {match} />
      <FontCards {match} />
      {@render children()}
      <button class="import" onclick={() => editor.files.click()}>
        <ImagePlus /> Browse
      </button>{/if}
  </div>{/key}
