<script lang="ts">
  import { cameraOf } from "@orbit/core";
  import { activeCamera, cameraPose, type Item } from "@orbit/core";
  import { world } from "$editor/scene";
  import { Video } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let { item }: { item: Item } = $props();
  const scene = $derived(editor.cameraScene);
  const camera = $derived(cameraOf(item)!);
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
      initial = cameraOf(base)!,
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
  class={["cameraFrame", { isLive: active, isChosen: selected }]}
  style:left={-pose.x * scale + "px"}
  style:top={-pose.y * scale + "px"}
  style:width={scene.width * scale + "px"}
  style:height={scene.height * scale + "px"}
>
  <button
    class="marker"
    title={selected ? "Move camera" : "Select camera · " + item.name}
    aria-label={item.name + " · " + pose.zoom + "×"}
    disabled={editor.blocked(item)}
    onpointerdown={(e) => begin(e)}
    onclick={(e) => {
      if (!e.detail) editor.select(item.id);
    }}
  >
    <Video size={17} fill="currentColor" />
  </button>
  {#if selected}
    {#each corners as corner, i}
      <button
        class="corner"
        disabled={editor.blocked(item)}
        title={"Resize camera " + (i + 1)}
        style:left={corner[0] > 0 ? "100%" : "0"}
        style:top={corner[1] > 0 ? "100%" : "0"}
        style:cursor={i % 2 ? "nesw-resize" : "nwse-resize"}
        style:transform={"translate(-50%, -50%) scale(" +
          -corner[0] +
          "," +
          -corner[1] +
          ")"}
        onpointerdown={(e) => begin(e, corner)}
      ></button>
    {/each}
  {/if}
</div>

<style>
  .cameraFrame {
    position: absolute;
    pointer-events: none;
    background: transparent;
    color: #c3d3ec;
  }
  .isLive {
    color: #ffce70;
  }
  .isChosen {
    z-index: 2;
  }
  button {
    pointer-events: auto;
    position: absolute;
    touch-action: none;
    color: inherit;
    padding: 0;
    border: 0;
    display: grid;
    place-items: center;
  }
  .marker {
    top: 50%;
    left: 50%;
    transform: translate(-50%, calc(-50% - 26px));
    cursor: pointer;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: #11162588;
    filter: drop-shadow(0 1px 2px #000a);
  }
  .isChosen .marker {
    cursor: move;
    transform: translate(-50%, -50%);
    box-shadow: 0 0 0 1px currentColor;
  }
  .marker:hover {
    background: #151920e0;
  }
  .corner,
  .corner:hover {
    width: 24px;
    height: 24px;
    background: transparent;
  }
  .corner::before {
    content: "";
    position: absolute;
    top: 10px;
    left: 10px;
    width: 26px;
    height: 20px;
    border-top: 3px solid currentColor;
    border-left: 3px solid currentColor;
    border-top-left-radius: 3px;
    pointer-events: none;
    filter: drop-shadow(0 1px 2px #000c);
  }
  .corner:hover::before {
    color: white;
  }
</style>
