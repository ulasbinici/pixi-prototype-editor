<script lang="ts">
  import { Waveform } from "@orbit/editor-ui";
  import { Volume2 } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { audioBank } = editor.services.assets;
</script>

{#if editor.soundSheet}
  {#each editor.soundSheet.regions.filter((r) => r.name
      .toLowerCase()
      .includes(editor.search.trim().toLowerCase())) as region}
    <button
      class="soundRegion"
      draggable="true"
      aria-pressed={editor.pickedAsset === region.name}
      title={"Drag sound " + region.name}
      ondragstart={(e) => {
        e.dataTransfer?.setData("orbit-sound", editor.soundSheet!.id);
        e.dataTransfer?.setData("orbit-region", region.name);
      }}
      onclick={() => (editor.pickedAsset = region.name)}
    >
      <div class="waveBox">
        <Waveform
          buffer={audioBank.get(editor.soundSheet.id)!.buffer}
          start={region.start}
          end={region.end}
        />
        <small>
          {region.loop ? "↻ " : ""}{(region.end - region.start).toFixed(2)} s
        </small>
      </div>
      <span class="assetBadge sound"><Volume2 /></span><span>
        {region.name}
      </span>
    </button>
  {:else}<small>No matching sounds</small>{/each}
{/if}
