<script lang="ts">
  import { names } from "$editor/keyframes";
  import { type Field } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let { field: f }: { field: Field } = $props();
</script>

<button
  class={[
    "keyadd",
    {
      lit: editor.tracks
        .get(f)
        ?.some((k) => Math.abs(editor.time - k.time) < 0.00001),
    },
  ]}
  title={"Keyframe " + names[f]}
  onclick={() => editor.insert(f)}
>
  ◆
</button>
