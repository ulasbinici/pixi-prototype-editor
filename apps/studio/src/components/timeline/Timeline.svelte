<script lang="ts">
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
      {#if editor.obj?.motion}
        {@const m = editor.obj.motion}
        <div class="line fx">
          <div class="property">Motion Path</div>
          <div class="lane">
            <button
              class="fxBlock"
              style:pointer-events="auto"
              style:left={(100 * m.start) / editor.span + "%"}
              style:width={(100 *
                (m.repeat === -1
                  ? editor.span - m.start
                  : m.duration * (1 + m.repeat))) /
                editor.span +
                "%"}
              onclick={() => editor.seek(m.start)}
            >
              {m.ease} · {m.duration}s × {m.repeat === -1 ? "∞" : 1 + m.repeat}
            </button>
          </div>
        </div>
      {/if}
      <PropertyTracks />
    </div>
    <KeyInspector />
  {:else}<p>Select a sprite in Hierarchy to animate its properties.</p>{/if}
</div>
