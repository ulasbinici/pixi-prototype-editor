<script lang="ts">
  import { untrack } from "svelte";
  import Modal from "./Modal.svelte";
  import { type SoundAsset, type SoundClip } from "./audio";
  import { audioBank } from "./editor";
  import Waveform from "./Waveform.svelte";
  let {
    assets,
    clip,
    existing,
    save,
    cancel,
  }: {
    assets: SoundAsset[];
    clip: SoundClip;
    existing: boolean;
    save: (c: SoundClip, remove?: boolean) => void;
    cancel: () => void;
  } = $props();
  let draft = $state<SoundClip>(untrack(() => ({ ...clip })));
  const asset = $derived(assets.find((a) => a.id === draft.asset)!);
  const range = $derived(asset.regions.find((r) => r.name === draft.region)!);
  function select(a: SoundAsset, index = 0) {
    const r = a.regions[index];
    draft.asset = a.id;
    draft.region = r.name;
    draft.loop = r.loop;
  }
</script>

<Modal
  title={existing ? "Edit sound" : "Add sound"}
  action="Save clip"
  {cancel}
  accept={() => save({ ...draft })}
  disabled={!(
    draft.start >= 0 &&
    draft.speed >= 0.1 &&
    draft.speed <= 8 &&
    draft.volume >= 0 &&
    draft.volume <= 1
  )}
>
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
        value={draft.region}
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
      (draft.speed || 1)
    ).toFixed(2)} s per play
  </small>
  <div class="pair">
    <label>
      Start (s)<input
        aria-label="Sound start"
        type="number"
        min="0"
        step=".01"
        bind:value={draft.start}
      />
    </label>
    <label>
      Speed (×)<input
        aria-label="Sound speed"
        type="number"
        min=".1"
        max="8"
        step=".05"
        bind:value={draft.speed}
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
      bind:value={draft.volume}
    />{Math.round(draft.volume * 100)}%
  </label>
  <div class="flags">
    <label>
      <input type="checkbox" bind:checked={draft.loop} />Loop
    </label><label>
      <input type="checkbox" bind:checked={draft.muted} />Mute
    </label>
  </div>
  {#snippet extra()}{#if existing}<button
        onclick={() => save({ ...draft }, true)}
      >
        Delete clip
      </button>{/if}{/snippet}
</Modal>

<style>
  .flags {
    display: flex;
    gap: 20px;
  }
  .flags input {
    width: 16px;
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
