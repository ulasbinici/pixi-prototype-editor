<script lang="ts">
  import { cameraOf, setCamera } from "@orbit/core";
  import { Accordion } from "@orbit/editor-ui";
  import { activeCamera, type CameraComponent } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { Camera } from "lucide-svelte";
  const editor = useEditor();
  const owner = $derived(editor.obj ?? activeCamera(editor.s));
  const camera = $derived(cameraOf(owner));
  function change(patch: Partial<CameraComponent>) {
    if (owner && camera)
      editor.edit({ camera: { ...camera, ...patch } }, owner.id);
  }
  const labels = { offsetX: "Offset X", offsetY: "Offset Y", zoom: "Zoom" };
  const center = ["zoom"] as const;
  const offset = ["offsetX", "offsetY", "zoom"] as const;
  const edges = ["x", "y", "width", "height"] as const;
</script>

<Accordion title="Camera 2D">
  {#if !editor.obj}
    <button onclick={editor.createCamera}><Camera /> Add camera</button>
    {#if owner}
      <label>
        Active camera<select
          value={owner.id}
          onchange={(e) =>
            editor.update((s) => (s.activeCamera = e.currentTarget.value))}
        >
          {#each editor.s.items.filter((i) => cameraOf(i)) as item}<option
              value={item.id}
            >
              {item.name}
            </option>{/each}
        </select>
      </label>
      <button onclick={() => editor.select(owner?.id)}>Select camera</button>
    {/if}
  {:else if !camera && cameraOf(owner, true)}<p>
      Camera disabled
    </p>{:else if !camera}
    <button
      onclick={() =>
        editor.update((s) => {
          const item = s.items.find((i) => i.id === editor.obj!.id)!;
          setCamera(item, { zoom: 1, offsetX: 0, offsetY: 0 });
          s.activeCamera ??= item.id;
        })}
    >
      Attach camera
    </button>
  {:else if owner?.id !== activeCamera(editor.s)?.id}
    <button onclick={() => editor.update((s) => (s.activeCamera = owner!.id))}>
      Make active
    </button>
  {:else}<p>Active camera</p>{/if}
  {#if camera && owner}
    <label>
      Follow<select
        value={camera.target ?? ""}
        onchange={(e) => change({ target: e.currentTarget.value || undefined })}
      >
        <option value="">Object transform</option>
        {#each editor.s.items.filter((i) => i.id !== owner?.id) as item}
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
    {#if camera.target}<p>
        Follow overrides the camera object's position and motion path. Drag the
        camera to adjust its offset.
      </p>
    {:else}<p>Move the object, animate its position or draw a motion path.</p>
      <button
        onclick={() => {
          editor.select(owner?.id);
          editor.setTool("path");
        }}
      >
        Draw camera path
      </button>{/if}
    <button onclick={() => editor.edit({ camera: undefined }, owner?.id)}>
      Remove camera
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
