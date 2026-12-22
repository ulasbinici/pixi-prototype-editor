<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import {
    shapes,
    generate,
    activePreset,
    template,
  } from "../../tools/PathPresets";
  const editor = useEditor();
  const motion = $derived(editor.obj!.motion!);
  const preset = $derived(activePreset(motion));
  let dragging = "";
  function change(key: string, value: number, slider = false) {
    if (!preset || !Number.isFinite(value)) return;
    const [, min, max, step] = shapes[preset.name].fields[key];
    const next = {
      ...preset,
      params: {
        ...preset.params,
        [key]: Math.max(min, Math.min(max, Math.round(value / step) * step)),
      },
    };
    editor.edit(
      { motion: { ...motion, preset: next, points: generate(next) } },
      editor.obj!.id,
      !slider || dragging !== key,
    );
    if (slider) dragging = key;
  }
  function reset() {
    if (!preset) return;
    const base = template(preset.name);
    editor.edit({
      motion: { ...motion, preset: base, points: generate(base) },
    });
  }
</script>

{#if preset}
  <div class="shape">
    <div class="heading">
      {preset.name}<button onclick={reset}>Reset shape</button>
    </div>
    {#each Object.entries(shapes[preset.name].fields) as [key, [label, min, max, step]] (key)}
      <div class="field">
        <span>{label}</span>
        <input
          aria-label={label}
          type="number"
          {min}
          {max}
          {step}
          value={preset.params[key]}
          onchange={(e) => change(key, e.currentTarget.valueAsNumber)}
        />
        <input
          type="range"
          aria-label={label + " slider"}
          {min}
          {max}
          {step}
          value={preset.params[key]}
          oninput={(e) => change(key, e.currentTarget.valueAsNumber, true)}
          onchange={() => (dragging = "")}
          onblur={() => (dragging = "")}
        />
      </div>
    {/each}
  </div>
{/if}

<style>
  .shape {
    border-bottom: 1px solid #39404a;
    padding-bottom: 8px;
    margin-bottom: 8px;
  }
  .heading,
  .field {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    flex-wrap: wrap;
  }
  .heading {
    color: #65e6c1;
    font-weight: 600;
  }
  button {
    color: #bbc9d9;
    font-size: 11px;
  }
  .field {
    display: grid;
    grid-template-columns: var(--property-label) minmax(0, 1fr);
    column-gap: 6px;
    margin-top: 6px;
    font-size: 12px;
  }
  input[type="number"] {
    width: 100%;
    flex: none;
  }
  input[type="range"] {
    grid-column: 2;
    width: 100%;
    height: 13px;
    accent-color: #65e6c1;
    padding: 0;
  }
</style>
