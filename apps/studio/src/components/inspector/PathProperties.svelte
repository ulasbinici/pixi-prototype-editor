<script lang="ts">
  import PathShape from "./PathShape.svelte";
  import { saveBlob } from "../../services/project/files";
  import { pathData, pathEases, type Motion } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const m = $derived(editor.obj!.motion!);
  function change(values: Partial<Motion>) {
    editor.edit({ motion: { ...m, ...values } });
  }
  const fields = ["start", "duration", "repeat", "offset"] as const;
  const flags = ["closed", "yoyo", "orient"] as const;
  function download(animation: boolean) {
    const item = editor.obj!;
    const { points, closed, preset, orient, start, ...timing } = m;
    const data = {
      version: 1,
      path: pathData(m),
      ...(animation
        ? {
            type: "motionPath",
            target: item.id,
            ...timing,
            delay: start,
            autoRotate: orient,
          }
        : {}),
    };
    saveBlob(
      item.name + (animation ? ".animation.json" : ".path.json"),
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
  }
</script>

<PathShape />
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
        min={field === "repeat" ? -1 : undefined}
        max={field === "repeat" ? 999 : undefined}
        title={field === "repeat" ? "-1 = infinite" : undefined}
        step={field === "repeat" ? 1 : 0.1}
        value={m[field]}
        onchange={(e) => change({ [field]: e.currentTarget.valueAsNumber })}
      />
    </label>
  {/each}
  <label>
    <input
      type="checkbox"
      checked={m.repeat === -1}
      onchange={(e) => change({ repeat: e.currentTarget.checked ? -1 : 0 })}
    />Infinite
  </label>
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
  <button disabled={m.points.length < 2} onclick={() => download(false)}>
    Export path
  </button>
  <button disabled={m.points.length < 2} onclick={() => download(true)}>
    Export animation
  </button>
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
