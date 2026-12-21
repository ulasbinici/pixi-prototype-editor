<script lang="ts">
  import { untrack } from "svelte";
  import { Modal } from "@orbit/editor-ui";
  import { type SoundAsset, type SoundClip } from "@orbit/core";
  import SoundFields from "$components/inspector/SoundFields.svelte";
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
  <SoundFields {assets} clip={draft} change={(next) => (draft = next)} />
  {#snippet extra()}{#if existing}<button
        onclick={() => save({ ...draft }, true)}
      >
        Delete clip
      </button>{/if}{/snippet}
</Modal>
