<script lang="ts">
  import type { SoundAsset, SoundClip } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const { audioBank } = useEditor().services.assets;
  import { Waveform } from "@orbit/editor-ui";
  let {
    assets,
    clip,
    change,
  }: {
    assets: SoundAsset[];
    clip: SoundClip;
    change: (next: SoundClip) => void;
  } = $props();
  const asset = $derived(assets.find((a) => a.id === clip.asset)!);
  const range = $derived(asset.regions.find((r) => r.name === clip.region)!);
  let volume = $derived(clip.volume);
  function select(a: SoundAsset, index = 0) {
    const r = a.regions[index];
    change({ ...clip, asset: a.id, region: r.name, loop: r.loop });
  }
  function number(input: HTMLInputElement, key: "start" | "speed") {
    const value = input.valueAsNumber;
    if (
      !Number.isFinite(value) ||
      value < +input.min ||
      (input.max && value > +input.max)
    ) {
      input.value = String(clip[key]);
      return;
    }
    change({ ...clip, [key]: value });
  }
</script>

<label>
  Sound<select
    aria-label="Sound asset"
    value={asset.id}
    onchange={(e) => select(assets[e.currentTarget.selectedIndex])}
  >
    {#each assets as a}<option value={a.id}>{a.name}</option>{/each}
  </select>
</label>
{#if asset.map}
  <label>
    Audio sprite<select
      aria-label="Audio sprite"
      value={clip.region}
      onchange={(e) => select(asset, e.currentTarget.selectedIndex)}
    >
      {#each asset.regions as r}<option value={r.name}>
          {r.name}
        </option>{/each}
    </select>
  </label>
{/if}
<Waveform
  buffer={audioBank.get(asset.id)!.buffer}
  start={range.start}
  end={range.end}
/>
<small>
  {range.start.toFixed(3)} – {range.end.toFixed(3)} s · {(
    (range.end - range.start) /
    (clip.speed || 1)
  ).toFixed(2)} s per play
</small>
<div class="pair">
  <label>
    Start (s)<input
      aria-label="Sound start"
      type="number"
      min="0"
      step=".01"
      value={clip.start}
      onchange={(e) => number(e.currentTarget, "start")}
    />
  </label>
  <label>
    Speed (×)<input
      aria-label="Sound speed"
      type="number"
      min=".1"
      max="8"
      step=".05"
      value={clip.speed}
      onchange={(e) => number(e.currentTarget, "speed")}
    />
  </label>
</div>
<label>
  Volume<input
    aria-label="Sound volume"
    type="range"
    min="0"
    max="1"
    step=".01"
    bind:value={volume}
    onchange={(e) => change({ ...clip, volume: e.currentTarget.valueAsNumber })}
  />{Math.round(volume * 100)}%
</label>
<div class="flags">
  <label>
    <input
      type="checkbox"
      checked={clip.loop}
      onchange={(e) => change({ ...clip, loop: e.currentTarget.checked })}
    />Loop
  </label><label>
    <input
      type="checkbox"
      checked={clip.muted}
      onchange={(e) => change({ ...clip, muted: e.currentTarget.checked })}
    />Mute
  </label>
</div>

<style>
  .flags {
    display: flex;
    gap: 20px;
  }
  .flags input {
    width: 16px;
    flex: none;
  }
  small {
    color: var(--dim);
  }
  label {
    gap: 10px;
    margin: 10px 0;
  }
  select {
    min-width: 0;
  }
</style>
