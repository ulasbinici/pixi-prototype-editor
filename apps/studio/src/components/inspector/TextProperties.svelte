<script lang="ts">
  import { names } from "$editor/keyframes";
  import { LetterText, Plus } from "lucide-svelte";
  import { type Item } from "@orbit/core";
  import KeyButton from "$components/inspector/KeyButton.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { glyphs } = editor.services.assets;
</script>

{#if editor.obj}
  {#if editor.obj.text !== undefined}
    <textarea
      aria-label="Content"
      value={editor.obj.text}
      onchange={(e) => editor.edit({ text: e.currentTarget.value })}></textarea>
    <label>
      Font<select
        aria-label="Font family"
        value={editor.obj.font}
        onchange={(e) => editor.edit({ font: e.currentTarget.value })}
      >
        {#if !editor.obj.bitmap}{#each ["Arial", "Georgia", "Verdana", "Impact", "Courier New", "Segoe UI"] as font}<option>
              {font}
            </option>{/each}
        {/if}{#each (editor.s.fonts ?? []).filter((f) => !!f.page === !!editor.obj?.bitmap) as f}<option
            value={f.id}
          >
            {f.name}
          </option>{/each}
      </select><button
        title="Import font"
        onclick={() =>
          editor.obj?.bitmap
            ? editor.files.click()
            : editor.importFonts(editor.obj?.id)}
      >
        <Plus />
      </button>
    </label>
    {#if editor.obj.bitmap}<button
        class="sheetBrowse"
        onclick={() => editor.browseSheet(editor.obj!.font!)}
      >
        <LetterText /> Browse glyphs
      </button>{/if}
    {#each editor.fields.slice(5) as k}
      <div class="propfield detail">
        <KeyButton field={k} /><label>
          {names[k]}<input
            type="number"
            value={editor.value(k)}
            onchange={(e) => editor.property(k, e.currentTarget.valueAsNumber)}
          />
        </label>
      </div>
    {/each}
    <label>
      Align<select
        value={editor.obj.align}
        onchange={(e) =>
          editor.edit({
            align: e.currentTarget.value as Item["align"],
          })}
      >
        <option>left</option><option>center</option><option> right </option>
      </select>
    </label>
    <label>
      Line height<input
        type="number"
        min="0"
        value={editor.obj.lineHeight ?? 0}
        onchange={(e) =>
          editor.edit({
            lineHeight: Math.max(0, +e.currentTarget.value),
          })}
      />
    </label>
    <label>
      Wrap width<input
        type="number"
        min="0"
        value={editor.obj.wrap ?? 0}
        onchange={(e) =>
          editor.edit({ wrap: Math.max(0, +e.currentTarget.value) })}
      />
    </label>
    {#if !editor.obj.bitmap}<label>
        Fill<input
          type="color"
          value={editor.obj.fill}
          onchange={(e) => editor.edit({ fill: e.currentTarget.value })}
        />
        Stroke<input
          type="color"
          value={editor.obj.stroke}
          onchange={(e) => editor.edit({ stroke: e.currentTarget.value })}
        />
      </label>
      <div class="textButtons">
        {#each ["bold", "italic", "shadow"] as prop}<button
            class={{ active: editor.obj[prop as "bold"] }}
            onclick={() =>
              editor.edit({ [prop]: !editor.obj?.[prop as "bold"] })}
          >
            {prop}
          </button>{/each}
      </div>
    {/if}{/if}{/if}
