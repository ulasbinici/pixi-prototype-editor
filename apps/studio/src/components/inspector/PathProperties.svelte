<script lang="ts">
  import { pathEases, type Motion } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const m = $derived(editor.obj!.motion!);
  function change(values: Partial<Motion>) {
    editor.edit({ motion: { ...m, ...values } });
  }
  const fields = ["start", "duration", "repeat", "offset"] as const;
  const flags = ["closed", "yoyo", "orient"] as const;
</script>

<div class="pathPanel">
  <button
    onclick={() => {
      editor.stop();
      editor.setTool("path");
    }}
  >
    Edit path · {m.points.length} points
  </button>
  <button
    onclick={() => {
      editor.setTool("v");
      editor.edit({ motion: undefined });
    }}
  >
    Remove path
  </button>
  {#each fields as field}
    <label>
      {field === "offset" ? "Angle °" : field}<input
        type="number"
        step={field === "repeat" ? 1 : 0.1}
        value={m[field]}
        onchange={(e) => change({ [field]: e.currentTarget.valueAsNumber })}
      />
    </label>
  {/each}
  <label>
    Ease<select
      value={m.ease}
      onchange={(e) =>
        change({ ease: e.currentTarget.value as Motion["ease"] })}
    >
      {#each pathEases as ease}<option>{ease}</option>{/each}
    </select>
  </label>
  {#each flags as flag}<label>
      <input
        type="checkbox"
        checked={m[flag]}
        onchange={(e) => change({ [flag]: e.currentTarget.checked })}
      />{flag === "orient" ? "Auto rotate" : flag}
    </label>{/each}
</div>

<style>
  .pathPanel {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  .pathPanel label {
    display: flex;
    gap: 4px;
    align-items: center;
    text-transform: capitalize;
  }
  .pathPanel input[type="number"],
  select {
    min-width: 0;
    width: 100%;
  }
  .pathPanel button {
    background: #303946;
    padding: 6px;
  }
</style>
