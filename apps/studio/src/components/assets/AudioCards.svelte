<script lang="ts">
  import { Grid2X2 } from "lucide-svelte";
  import { Waveform } from "$components/ui";
  import { Volume2 } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { audioBank } = editor.services.assets;
  let {
    match,
  }: { match: (kind: string, name: string, id: string) => boolean } = $props();
</script>

{#each (editor.s.sounds ?? []).filter( (x) => match("Audio", x.name, x.id) ) as asset}
  <button
    class="soundTile"
    draggable={!asset.map}
    ondragstart={(e) => {
      if (asset.map) {
        e.preventDefault();
        return;
      }
      e.dataTransfer?.setData("orbit-sound", asset.id);
      e.dataTransfer?.setData("orbit-region", asset.regions[0].name);
    }}
    title={(asset.map ? "Double-click to open audio sprite " : "Drag sound ") +
      asset.name}
    data-file={asset.id}
    aria-pressed={editor.pickedAsset === asset.id}
    onclick={() => (editor.pickedAsset = asset.id)}
    ondblclick={() => {
      if (asset.map) editor.browseSheet(asset.id);
    }}
    onkeydown={(e) => {
      if (e.key === "Enter" && asset.map) {
        e.preventDefault();
        editor.browseSheet(asset.id);
      }
    }}
  >
    <div class="waveBox">
      <Waveform buffer={audioBank.get(asset.id)!.buffer} /><small>
        {asset.map
          ? asset.regions.length + " cues"
          : asset.duration.toFixed(2) + " s"}
      </small>
    </div>
    <span class="assetBadge sound">
      {#if asset.map}<Grid2X2 />{:else}<Volume2 />{/if}
    </span><span>
      {asset.name}
    </span>
  </button>
{/each}
