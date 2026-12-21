<script lang="ts">
  import { ImagePlus } from "lucide-svelte";
  import AudioRegions from "$components/assets/AudioRegions.svelte";
  import BitmapGlyphs from "$components/assets/BitmapGlyphs.svelte";
  import AtlasFrames from "$components/assets/AtlasFrames.svelte";
  import AudioCards from "$components/assets/AudioCards.svelte";
  import ImageCards from "$components/assets/ImageCards.svelte";
  import FontCards from "$components/assets/FontCards.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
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
      <AudioCards />
      <ImageCards />
      <FontCards />
      <button class="import" onclick={() => editor.files.click()}>
        <ImagePlus /> Browse
      </button>{/if}
  </div>{/key}
