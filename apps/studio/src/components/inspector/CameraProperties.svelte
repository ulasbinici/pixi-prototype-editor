<script lang="ts">
  import { Accordion } from "@orbit/editor-ui";
  import { createCamera, type Camera2D } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { Camera } from "lucide-svelte";
  const editor = useEditor();
  const camera = $derived(editor.s.camera);
  function change(patch: Partial<Camera2D>) {
    editor.update((d) => {
      if (d.camera) Object.assign(d.camera, patch);
    });
  }
  const labels = {
    x: "Center X",
    y: "Center Y",
    offsetX: "Offset X",
    offsetY: "Offset Y",
    zoom: "Zoom",
  };
  const center = ["x", "y", "zoom"] as const;
  const offset = ["offsetX", "offsetY", "zoom"] as const;
  const edges = ["x", "y", "width", "height"] as const;
</script>

<Accordion title="Camera 2D">
  {#if camera}
    <label>
      Follow<select
        value={camera.target ?? ""}
        onchange={(e) => change({ target: e.currentTarget.value || undefined })}
      >
        <option value="">Fixed position</option>
        {#each editor.s.items as item}
          <option value={item.id}>{item.name}</option>
        {/each}
      </select>
    </label>
    {#each camera.target ? offset : center as k}
      <label>
        {labels[k]}<input
          type="number"
          step={k === "zoom" ? 0.1 : 1}
          min={k === "zoom" ? 0.1 : undefined}
          max={k === "zoom" ? 10 : undefined}
          value={camera[k]}
          onchange={(e) => change({ [k]: e.currentTarget.valueAsNumber })}
        />
      </label>
    {/each}
    <label>
      World bounds<input
        type="checkbox"
        checked={!!camera.bounds}
        onchange={(e) =>
          change({
            bounds: e.currentTarget.checked
              ? { x: 0, y: 0, width: editor.s.width, height: editor.s.height }
              : undefined,
          })}
      />
    </label>
    {#if camera.bounds}
      {#each edges as k}
        <label>
          World {k}<input
            type="number"
            min={k === "width" || k === "height" ? 1 : undefined}
            value={camera.bounds[k]}
            onchange={(e) =>
              change({
                bounds: {
                  ...camera!.bounds!,
                  [k]: e.currentTarget.valueAsNumber,
                },
              })}
          />
        </label>
      {/each}
    {/if}
    <p>Press Play to see the camera. Stop to edit the scene.</p>
    <button
      onclick={() =>
        editor.update((d) => {
          delete d.camera;
        })}
    >
      Remove camera
    </button>
  {:else}
    <button
      onclick={() =>
        editor.update((d) => {
          d.camera = createCamera(d);
        })}
    >
      <Camera /> Add camera
    </button>
  {/if}
</Accordion>

<style>
  p {
    font-size: 12px;
    color: #aab6c8;
    line-height: 1.5;
  }
  select {
    min-width: 0;
    max-width: 65%;
  }
  button {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    background: #303640;
    border-radius: 5px;
  }
  button:hover {
    color: #65e6c1;
  }
</style>
