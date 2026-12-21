<script lang="ts">
  import { clipLength } from "@orbit/core";
  import { Volume2, VolumeX } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#each editor.s.audioClips ?? [] as clip, index}
  <div class={["line", { highlight: clip.id === editor.soundId }]}>
    <div class="property">
      <button
        title={clip.muted ? "Unmute clip" : "Mute clip"}
        onclick={() =>
          editor.saveSound({ ...clip, muted: !clip.muted }, false, true)}
      >
        {#if clip.muted}<VolumeX />{:else}<Volume2 />{/if}
      </button>
      <button
        class="soundName"
        title="Inspect sound"
        onclick={() => editor.selectSound(clip)}
      >
        #{index + 1} · {editor.soundLabel(clip)}
      </button>
    </div>
    <div class="lane">
      <button
        class="surface"
        aria-label="Scrub audio"
        onpointerdown={editor.scrub}
      ></button>
      <button
        class={["audioBlock", { muted: clip.muted }]}
        title={"Edit sound " + clip.region}
        style:left={(100 *
          (editor.audioDrag?.id === clip.id
            ? editor.audioDrag.start
            : clip.start)) /
          editor.span +
          "%"}
        style:width={(100 * clipLength(editor.s, clip)) / editor.span + "%"}
        onpointerdown={(e) => editor.moveSound(e, clip)}
        onclick={(e) => {
          if (!editor.suppressSoundClick || !e.detail)
            editor.soundDialog(
              editor.s.sounds!.find((a) => a.id === clip.asset),
              clip,
            );
          editor.suppressSoundClick = false;
        }}
      >
        {clip.loop ? "↻ " : ""}{clip.region === "Full sound"
          ? editor.s.sounds!.find((a) => a.id === clip.asset)?.name
          : clip.region} · {clip.speed}×
      </button>
      <mark style:left={Math.min(1, editor.time / editor.span) * 100 + "%"}
      ></mark>
    </div>
  </div>
{/each}
