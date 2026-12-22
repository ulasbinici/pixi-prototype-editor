<script lang="ts">
  import {
    ExternalLink,
    Play,
    Infinity as Infinite,
    Pause,
    Square,
  } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<div class="transport">
  <button
    class="mint"
    title="Play / Pause timeline"
    aria-pressed={editor.playing && !editor.solo && !editor.continuous}
    onclick={() => editor.toggle(false)}
  >
    {#if editor.playing && !editor.solo && !editor.continuous}<Pause
      />{:else}<Play fill="currentColor" />{/if}
  </button>
  <button
    class="forever"
    title="Play continuously / Pause"
    aria-pressed={editor.playing && editor.continuous}
    onclick={() => editor.toggle(true)}
  >
    {#if editor.playing && editor.continuous}<Pause />{:else}<Play
        fill="currentColor"
      />{/if}<Infinite />
  </button><button title="Stop" onclick={editor.stop}>
    <Square />
  </button><button title="Play in new tab" onclick={() => editor.openPreview()}>
    <ExternalLink />
  </button><code>
    {editor.time.toFixed(2)} s
  </code>
</div>
