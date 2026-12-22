<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";

  import type { Item } from "@orbit/core";
  const editor = useEditor();
  const items = $derived(editor.chosen);
  function common(key: "alpha" | "tint" | "blend") {
    const first = items[0]?.[key];
    return items.every((i) => i[key] === first) ? first : undefined;
  }
  function patch(values: Partial<Pick<Item, "alpha" | "blend" | "tint">>) {
    const ids = new Set(items.map((i) => i.id));
    editor.update((d) => {
      for (const item of d.items)
        if (ids.has(item.id)) Object.assign(item, values);
    });
  }
</script>

<fieldset disabled={editor.preview || items.some(editor.blocked)}>
  <legend>Selection · {items.length}</legend>
  <label>
    Alpha<input
      aria-label="Selection alpha"
      type="number"
      min="0"
      max="1"
      step="any"
      placeholder="Mixed"
      value={common("alpha") ?? ""}
      onchange={(e) => {
        const n = e.currentTarget.valueAsNumber;
        if (n >= 0 && n <= 1) patch({ alpha: n });
        else e.currentTarget.value = String(common("alpha") ?? "");
      }}
    />
  </label>
  <label>
    Tint<input
      type="color"
      aria-label="Selection tint"
      value={String(common("tint") ?? "#ffffff")}
      onchange={(e) => patch({ tint: e.currentTarget.value })}
    />{common("tint") ?? "Mixed"}
  </label>
  <label>
    Blend<select
      aria-label="Selection blend"
      value={common("blend") ?? ""}
      onchange={(e) => patch({ blend: e.currentTarget.value as Item["blend"] })}
    >
      <option value="" disabled>Mixed</option>
      {#each ["normal", "add", "multiply", "screen"] as mode}<option>
          {mode}
        </option>{/each}
    </select>
  </label>
  <div>
    {#each ["x", "y"] as axis}
      <button
        disabled={items.length < 3}
        title={"Distribute centers on " + axis.toUpperCase()}
        onclick={() => editor.distribute(axis === "x" ? "x" : "y")}
      >
        Distribute {axis.toUpperCase()}
      </button>
    {/each}
  </div>
</fieldset>
<small>Active object</small>

<style>
  fieldset {
    display: grid;
    gap: 8px;
    border: 1px solid #394351;
    border-radius: 6px;
    padding: 10px;
    margin: 0 0 12px;
    min-width: 0;
  }
  legend {
    color: #68dfcc;
    padding: 0 5px;
  }
  label {
    display: grid;
    align-items: center;
    gap: 8px;
    grid-template-columns: 30% minmax(0, 1fr) auto;
  }

  input,
  select {
    min-width: 0;
    flex: 1;
  }

  div {
    display: flex;
    gap: 6px;
  }
  button {
    flex: 1;
    background: #303843;
    padding: 6px;
    border-radius: 4px;
  }
  button:hover {
    color: #68dfcc;
  }
  small {
    display: block;
    color: #9ca9bd;
    margin-bottom: 6px;
  }
</style>
