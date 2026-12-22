<script lang="ts">
  import { names } from "$editor/keyframes";
  import KeyButton from "$components/inspector/KeyButton.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.obj?.shape}
  <div class="propertyRows graphics">
    {#each editor.fields.slice(5) as k}
      <div class="propfield">
        <KeyButton field={k} /><label>
          <span>{names[k]}</span><input
            type="number"
            step={k === "fillAlpha" ? 0.05 : 1}
            value={editor.value(k)}
            onchange={(e) => editor.property(k, e.currentTarget.valueAsNumber)}
          />
        </label>
      </div>
    {/each}
    {#if editor.obj.shape === "Star" || editor.obj.shape === "Polygon"}<label>
        Points<input
          type="number"
          min="3"
          max="32"
          value={editor.obj.sides}
          onchange={(e) =>
            editor.edit({
              sides: Math.min(32, Math.max(3, +e.currentTarget.value || 3)),
            })}
        />
      </label>{/if}
    {#if editor.obj.shape !== "Line"}<label>
        Fill<input
          type="checkbox"
          checked={editor.obj.filled}
          onchange={(e) => editor.edit({ filled: e.currentTarget.checked })}
        />
      </label>
      <label>
        Fill color<input
          aria-label="Fill color"
          type="color"
          value={editor.obj.fill}
          onchange={(e) => editor.edit({ fill: e.currentTarget.value })}
        />
      </label>{/if}
    <label>
      Stroke<input
        type="color"
        value={editor.obj.stroke}
        onchange={(e) => editor.edit({ stroke: e.currentTarget.value })}
      />
    </label>
    <label>
      Alignment<select
        value={editor.obj.strokeAlign}
        onchange={(e) => editor.edit({ strokeAlign: +e.currentTarget.value })}
      >
        <option value={0}>Inside</option><option value={0.5}>
          Center
        </option><option value={1}>Outside</option>
      </select>
    </label>
  </div>
{/if}

<style>
  .propfield span {
    padding-right: 22px;
    white-space: normal;
    line-height: 14px;
  }
  .propfield input {
    grid-column: 2 / -1;
  }
</style>
