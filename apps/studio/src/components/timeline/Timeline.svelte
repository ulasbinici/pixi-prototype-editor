<script lang="ts">
  import { sprite } from "@orbit/core";
  import TimelineRuler from "$components/timeline/TimelineRuler.svelte";
  import AudioTracks from "$components/timeline/AudioTracks.svelte";
  import PlaybackTracks from "$components/timeline/PlaybackTracks.svelte";
  import PropertyTracks from "$components/timeline/PropertyTracks.svelte";
  import KeyInspector from "$components/timeline/KeyInspector.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<div class="timeline">
  {#if editor.obj || editor.s.sounds?.length}
    <div class="lanes">
      <TimelineRuler />
      <AudioTracks />
      <PlaybackTracks />
      <PropertyTracks />
    </div>
    <KeyInspector />
  {:else}<p>Select a sprite in Hierarchy to animate its properties.</p>{/if}
</div>
