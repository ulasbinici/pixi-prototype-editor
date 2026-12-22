<script lang="ts">
  import { type Item } from "@orbit/core";
  import KeyButton from "$components/inspector/KeyButton.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.obj}
  <div class="propertyRows appearance">
    <div class="propfield">
      <KeyButton field="alpha" />
      <label>
        Alpha<input
          type="range"
          min="0"
          max="1"
          step=".01"
          value={editor.value("alpha")}
          onchange={(e) =>
            editor.property("alpha", e.currentTarget.valueAsNumber)}
        /><span>{Math.round(editor.value("alpha") * 100)}%</span>
      </label>
    </div>
    <label>
      Tint<input
        type="color"
        value={editor.obj.tint}
        onchange={(e) => editor.edit({ tint: e.currentTarget.value })}
      /><span>{editor.obj.tint}</span>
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
  </div>
{/if}

<style>
  span {
    font-variant-numeric: tabular-nums;
    text-transform: none;
    min-width: 4em;
    text-align: right;
  }
  input[type="range"] {
    margin: 0;
    padding: 0;
  }
</style>
