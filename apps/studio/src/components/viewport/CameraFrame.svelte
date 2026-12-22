<script lang="ts">
  import { activeCamera, cameraPose, type Item } from "@orbit/core";
  import { world } from "$editor/scene";
  import { Camera } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let { item }: { item: Item } = $props();
  const scene = $derived(editor.cameraScene);
  const camera = $derived(item.camera!);
  const selected = $derived(editor.obj?.id === item.id);
  const active = $derived(activeCamera(scene)?.id === item.id);
  const pose = $derived(
    cameraPose(scene, world(scene, camera.target ?? item.id), {
      ...camera,
      x: item.x,
      y: item.y,
    }),
  );
  const scale = $derived(editor.z / pose.zoom);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  function begin(e: PointerEvent, corner?: readonly [number, number]) {
    e.stopPropagation();
    if (e.button !== 0 || editor.blocked(item)) return;
    e.preventDefault();
    const id = item.id,
      base = editor.s.items.find((i) => i.id === id)!,
      initial = base.camera!,
      z = editor.z;
    if (!selected) editor.pick(id, e);
    if (!corner && !initial.target) {
      editor.gesture(e, "v");
      return;
    }
    const w = scene.width / initial.zoom,
      h = scene.height / initial.zoom;

    let first = true;
    editor.drag = (m) => {
      const dx = (m.clientX - e.clientX) / z,
        dy = (m.clientY - e.clientY) / z;
      if (corner) {
        const ratio =
          1 + (2 * (dx * w * corner[0] + dy * h * corner[1])) / (w * w + h * h);
        const zoom = Math.min(
          10,
          Math.max(
            0.1,
            Math.round((initial.zoom / Math.max(0.001, ratio)) * 1000) / 1000,
          ),
        );
        editor.edit({ camera: { ...initial, zoom } }, id, first);
      } else if (initial.target) {
        editor.edit(
          {
            camera: {
              ...initial,
              offsetX: initial.offsetX + dx,
              offsetY: initial.offsetY + dy,
            },
          },
          id,
          first,
        );
      }
      first = false;
    };
  }
</script>

<div
  class={["cameraFrame", { active, selected }]}
  style:left={-pose.x * scale + "px"}
  style:top={-pose.y * scale + "px"}
  style:width={scene.width * scale + "px"}
  style:height={scene.height * scale + "px"}
>
  <button
    class="tag"
    title={"Select camera · " + item.name}
    disabled={editor.blocked(item)}
    onpointerdown={(e) => begin(e)}
    onclick={(e) => {
      if (!e.detail) editor.select(item.id);
    }}
  >
    <Camera size={14} />{item.name} · {pose.zoom}×
  </button>
  {#if selected && !editor.blocked(item)}
    <button class="move" title="Move camera" onpointerdown={(e) => begin(e)}>
      <Camera size={18} />
    </button>
    {#each corners as corner, i}
      <button
        class="corner"
        title={"Resize camera " + (i + 1)}
        style:left={corner[0] > 0 ? "100%" : "0"}
        style:top={corner[1] > 0 ? "100%" : "0"}
        style:cursor={i % 2 ? "nesw-resize" : "nwse-resize"}
        onpointerdown={(e) => begin(e, corner)}
      ></button>
    {/each}
  {/if}
</div>

<style>
  .cameraFrame {
    position: absolute;
    box-sizing: border-box;
    border: 1px dashed currentColor;
    pointer-events: none;
    color: #9aaac5;
    opacity: 0.7;
  }
  .active {
    color: #ffce70;
    opacity: 1;
  }
  .selected {
    border: 2px solid;
    opacity: 1;
    z-index: 2;
  }
  button {
    pointer-events: auto;
    position: absolute;
    touch-action: none;
    cursor: move;
    border-radius: 4px;
    background: #141822ed;
    color: inherit;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }
  .tag {
    top: 7px;
    left: 7px;
    font: 11px monospace;
    padding: 4px 7px;
    gap: 5px;
    white-space: nowrap;
  }
  .move,
  .corner {
    transform: translate(-50%, -50%);
    border: 1px solid currentColor;
  }
  .move {
    top: 50%;
    left: 50%;
    width: 32px;
    height: 32px;
    border-radius: 50%;
  }
  .corner {
    width: 12px;
    height: 12px;
    background: currentColor;
    border: 1px solid #141822;
    border-radius: 2px;
  }
</style>
