<script lang="ts">
  import { Eye } from "lucide-svelte";
  import { type Item } from "@orbit/core";
  import KeyButton from "$components/inspector/KeyButton.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.obj}
  <h4><Eye /> Appearance</h4>
  <div class="alphaField">
    <label>
      Alpha<input
        type="range"
        min="0"
        max="1"
        step=".01"
        value={editor.value("alpha")}
        onchange={(e) =>
          editor.property("alpha", e.currentTarget.valueAsNumber)}
      />{Math.round(editor.value("alpha") * 100)}%
    </label><KeyButton field={"alpha"} />
  </div>
  <label>
    Tint<input
      type="color"
      value={editor.obj.tint}
      onchange={(e) => editor.edit({ tint: e.currentTarget.value })}
    />{editor.obj.tint}
  </label>
  <label>
    Blend<select
      value={editor.obj.blend}
      onchange={(e) =>
        editor.edit({ blend: e.currentTarget.value as Item["blend"] })}
    >
      {#each ["normal", "add", "multiply", "screen"] as b}<option>
          {b}
        </option>{/each}
    </select>
  </label>
{/if}
