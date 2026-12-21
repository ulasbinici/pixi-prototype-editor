<script lang="ts">
  import { Volume2, VolumeX } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.ready && !editor.playing && editor.s.audioClips?.length && !editor.hand}
  <div class="soundMarkers">
    <button
      class={[
        "soundMarker",
        { muted: editor.s.audioClips.every((c) => c.muted) },
      ]}
      aria-label={"Scene sounds (" + editor.s.audioClips.length + ")"}
      aria-pressed={!!editor.activeSound}
      title="Inspect scene sounds"
      onpointerdown={(e) => {
        if (e.button === 0) e.stopPropagation();
      }}
      onclick={() =>
        editor.selectSound(editor.activeSound ?? editor.s.audioClips![0])}
    >
      {#if editor.s.audioClips.every((c) => c.muted)}<VolumeX />{:else}<Volume2
        />{/if}
      <small>{editor.s.audioClips.length}</small>
    </button>
  </div>
{/if}

<style>
  .soundMarkers {
    position: absolute;
    z-index: 3;
    top: 10px;
    left: 10px;
    width: fit-content;
    pointer-events: none;
    padding: 3px;
  }
  .soundMarker {
    position: relative;
    pointer-events: auto;
    min-width: 34px;
    height: 32px;
    gap: 6px;
    border-radius: 16px;
    background: #112738eb;
    border: 1px solid #5286a5;
    color: #90deff;
    box-shadow: 0 2px 5px #0006;
  }
  .soundMarker.muted {
    background: #242730e8;
    color: #a6adb9;
    border-color: #626d7b;
  }
  .soundMarker:hover,
  .soundMarker[aria-pressed="true"] {
    border-color: var(--mint);
    color: var(--mint);
    background: #173937;
    box-shadow: 0 0 0 2px #68ffda47;
  }
  .soundMarker small {
    font: 600 12px monospace;
    padding-right: 2px;
  }
</style>
