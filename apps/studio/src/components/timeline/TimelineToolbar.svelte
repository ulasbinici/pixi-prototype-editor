<script lang="ts">
  import { RotateCcw } from "lucide-svelte";
  import { Volume2 } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<button
  title="Add audio clip"
  onclick={() => editor.soundDialog(editor.s.sounds?.[0])}
>
  <Volume2 /> + Sound
</button>
<button
  aria-pressed={editor.autoKey}
  class="autoKey"
  title="Auto Key · record changed transforms on drag"
  onclick={() => (editor.autoKey = !editor.autoKey)}
>
  ● Auto Key
</button>
<button
  title="Previous key"
  onclick={() =>
    editor.seek(
      editor.frameTimes.filter((t) => t < editor.time - 0.00001).at(-1) ?? 0,
    )}
>
  ◀
</button>
<input
  class="clock"
  aria-label="Playhead seconds"
  type="number"
  min="0"
  step=".01"
  value={+editor.time.toFixed(3)}
  onchange={(e) => {
    if (Number.isFinite(e.currentTarget.valueAsNumber)) {
      editor.length = Math.max(
        editor.length,
        Math.ceil(e.currentTarget.valueAsNumber),
      );
      editor.seek(e.currentTarget.valueAsNumber);
    }
  }}
/>
<button
  title="Next key"
  onclick={() =>
    editor.seek(
      editor.frameTimes.find((t) => t > editor.time + 0.00001) ?? editor.end,
    )}
>
  ▶
</button>
<button
  title="Extend ruler by 1 second"
  onclick={() => (editor.length = editor.span + 1)}
>
  + 1s
</button>
<button title="Stop preview" onclick={editor.stop}>
  <RotateCcw />
</button>
