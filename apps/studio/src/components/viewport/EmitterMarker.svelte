<script lang="ts">
  import { nativeProps, type Item, type Scene } from "@orbit/core";
  import { world, matrix } from "$editor/scene";
  import { Sparkles } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let { scene, item }: { scene: Scene; item: Item } = $props();
  const p = $derived(nativeProps(item, "orbit.particles")!);
  const model = $derived(matrix(world(scene, item.id)));
  const point = $derived(
    model.apply({
      x: (item.pivotX ?? 0) + p.offsetX,
      y: (item.pivotY ?? 0) + p.offsetY,
    }),
  );
  const spawn = $derived(
    p.behaviors.find(
      (b) =>
        b.enabled &&
        (b.type === "spawnShape" ||
          b.type === "spawnTorus" ||
          b.type === "spawnBurst"),
    ),
  );
  const parent = $derived(matrix(world(scene, item.parent)));
  const c = $derived(spawn?.config ?? {});
  const radius = $derived(Number(c.maxRadius ?? c.distance ?? 0));
  const w = $derived(Number(c.width ?? radius * 2));
  const h = $derived(Number(c.height ?? radius * 2));
  const selected = $derived(editor.obj?.id === item.id);
  function begin(e: PointerEvent) {
    e.stopPropagation();
    if (e.button !== 0 || editor.blocked(item)) return;
    e.preventDefault();
    const id = item.id,
      base = editor.s.items.find((i) => i.id === id)!,
      origin = p,
      z = editor.z,
      time = editor.time;
    const standalone =
      !!item.group && !scene.items.some((i) => i.parent === id);
    const m = standalone ? matrix(world(scene, item.parent)) : model;
    if (Math.abs(m.a * m.d - m.b * m.c) < 1e-8) return;
    const start = m.applyInverse({ x: 0, y: 0 });
    if (!selected) {
      editor.select(id);
      if (time) editor.seek(time);
    }
    let first = true;
    editor.drag = (ev) => {
      const to = m.applyInverse({
        x: (ev.clientX - e.clientX) / z,
        y: (ev.clientY - e.clientY) / z,
      });
      const dx = to.x - start.x,
        dy = to.y - start.y;
      if (first && Math.abs(dx) + Math.abs(dy) < 0.1) return;
      const round = (x: number) => Math.round(x * 100) / 100;
      if (standalone)
        editor.edit(
          { x: round(base.x + dx), y: round(base.y + dy) },
          id,
          first,
        );
      else
        editor.edit(
          {
            nativeComponents: base.nativeComponents!.map((c) =>
              c.type === "orbit.particles"
                ? {
                    ...c,
                    properties: {
                      ...origin,
                      offsetX: round(origin.offsetX + dx),
                      offsetY: round(origin.offsetY + dy),
                    },
                  }
                : c,
            ),
          },
          id,
          first,
        );
      if (time) editor.seek(time);
      first = false;
    };
  }
</script>

{#if selected && spawn}
  <svg
    class="spawn-guide"
    aria-hidden="true"
    width="1"
    height="1"
    style:left={point.x * editor.z + "px"}
    style:top={point.y * editor.z + "px"}
  >
    <g
      transform={`scale(${editor.z}) matrix(${parent.a} ${parent.b} ${parent.c} ${parent.d} 0 0)`}
    >
      {#if c.shape === "Rectangle"}
        <rect x={-w / 2} y={-h / 2} width={w} height={h} />
      {:else}
        <ellipse rx={w / 2} ry={h / 2} />
        {#if spawn.type === "spawnTorus"}<circle r={Number(c.minRadius)} />{/if}
      {/if}
    </g>
  </svg>
{/if}
<button
  class={["emitter", { selected }]}
  title={"Move emitter · " + item.name}
  style:left={point.x * editor.z + "px"}
  style:top={point.y * editor.z + "px"}
  disabled={editor.blocked(item)}
  onpointerdown={begin}
  onclick={(e) => {
    if (!e.detail) editor.select(item.id);
  }}
  ondblclick={(e) => {
    e.stopPropagation();
    editor.panel = "Particles";
  }}
>
  <Sparkles />
</button>

<style>
  .spawn-guide {
    position: absolute;
    overflow: visible;
    pointer-events: none;
    fill: none;
    stroke: #dfa2ff;
    stroke-dasharray: 5 4;
    z-index: 6;
  }
  .spawn-guide g > * {
    vector-effect: non-scaling-stroke;
  }
  .emitter {
    position: absolute;
    pointer-events: auto;
    transform: translate(-50%, -50%);
    border: 1px solid currentColor;
    background: #19112bc9;
    color: #dfa2ff;
    cursor: move;
    border-radius: 50%;
    padding: 4px;
    width: 24px;
    height: 24px;
    z-index: 7;
    touch-action: none;
  }
  .selected {
    outline: 1px solid #d6a5ff;
    outline-offset: 3px;
  }
  .emitter:hover {
    background: #4e3268;
  }
  .emitter :global(svg) {
    width: 15px;
    height: 15px;
    pointer-events: none;
  }
</style>
