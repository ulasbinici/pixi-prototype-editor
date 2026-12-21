<script lang="ts">
  import { type Scene } from "@orbit/core";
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
