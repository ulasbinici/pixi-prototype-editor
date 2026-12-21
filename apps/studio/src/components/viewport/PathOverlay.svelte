<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import { world, matrix } from "$editor/scene";
  import { newMotion, pathData } from "@orbit/core";
  const editor = useEditor();
  const obj = $derived(editor.obj!);
  const motion = $derived(obj.motion ?? newMotion());
  const transform = $derived.by(() => {
    const t = matrix(world(editor.s, obj.parent));
    const { x, y } = t.apply(obj);
    return "matrix(" + [t.a, t.b, t.c, t.d, x, y].join(" ") + ")";
  });
  function position(e: PointerEvent) {
    const box = editor.stage.getBoundingClientRect();
    const p = matrix(world(editor.s, obj.parent)).applyInverse({
      x: (e.clientX - box.left) / editor.z,
      y: (e.clientY - box.top) / editor.z,
    });
    return { x: Math.round(p.x - obj.x), y: Math.round(p.y - obj.y) };
  }
  function draw(e: PointerEvent) {
    if (e.button !== 0) return;
    e.stopPropagation();
    editor.edit({
      motion: { ...motion, points: [...motion.points, position(e)] },
    });
  }
</script>

<svg
  role="application"
  aria-label="Motion path"
  viewBox={"0 0 " + editor.s.width + " " + editor.s.height}
  onpointerdown={draw}
>
  <g {transform}>
    <path
      d={pathData(motion)}
      stroke="#55ffdb"
      stroke-width="2"
      vector-effect="non-scaling-stroke"
      fill="none"
    />
    {#each motion.points as p, i}
      <circle
        cx={p.x}
        cy={p.y}
        r={5 / editor.z}
        fill={i ? "white" : "#55ffdb"}
      />
    {/each}
  </g>
</svg>

<style>
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    cursor: crosshair;
    pointer-events: auto;
    touch-action: none;
    z-index: 4;
  }
</style>
