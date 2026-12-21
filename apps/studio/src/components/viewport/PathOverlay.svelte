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
  let move: ((e: PointerEvent) => void) | undefined;
  function draw(e: PointerEvent) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const svg = e.currentTarget as SVGSVGElement;
    const target = e.target as SVGElement;
    if (target.dataset.index !== undefined) {
      const index = Number(target.dataset.index);
      const handle = target.dataset.handle as
        "incoming" | "outgoing" | undefined;
      const start = motion.points[index];
      if (e.altKey) {
        const points = structuredClone(motion.points);
        if (handle) delete points[index][handle];
        else if (index) points.splice(index, 1);
        editor.edit({
          motion:
            points.length > 1
              ? { ...motion, preset: undefined, points }
              : undefined,
        });
        return;
      }
      svg.setPointerCapture(e.pointerId);
      let first = true;
      move = (m) => {
        const point = position(m);
        const points = structuredClone(motion.points);
        const knot = points[index];
        if (!knot) return;
        if (handle) knot[handle] = point;
        else if (e.shiftKey) {
          knot.outgoing = point;
          knot.incoming = {
            x: 2 * start.x - point.x,
            y: 2 * start.y - point.y,
          };
        } else if (index) {
          Object.assign(knot, point);
          for (const h of ["incoming", "outgoing"] as const) {
            const old = start[h];
            if (old)
              knot[h] = {
                x: old.x + point.x - start.x,
                y: old.y + point.y - start.y,
              };
          }
        } else return;
        editor.edit(
          { motion: { ...motion, preset: undefined, points } },
          obj.id,
          first,
        );
        first = false;
      };
      return;
    }
    editor.edit({
      motion: {
        ...motion,
        preset: undefined,
        points: [...motion.points, position(e)],
      },
    });
  }
</script>

<svg
  role="application"
  aria-label="Motion path"
  viewBox={"0 0 " + editor.s.width + " " + editor.s.height}
  onpointerdown={draw}
  onpointermove={(e) => move?.(e)}
  onlostpointercapture={() => (move = undefined)}
  onpointerup={() => (move = undefined)}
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
      {#each Object.entries( { incoming: p.incoming, outgoing: p.outgoing } ) as [h, control]}
        {#if control}
          <line
            x1={p.x}
            y1={p.y}
            x2={control.x}
            y2={control.y}
            stroke="#ffca76"
            stroke-width={1 / editor.z}
          />
          <circle
            data-index={i}
            data-handle={h}
            cx={control.x}
            cy={control.y}
            r={5 / editor.z}
            fill="#ffca76"
          />
        {/if}
      {/each}
      <circle
        data-index={i}
        cx={p.x}
        cy={p.y}
        r={5 / editor.z}
        fill={i ? "white" : "#55ffdb"}
      />
    {/each}
  </g>
</svg>

<style>
  circle {
    cursor: grab;
    stroke: #151b25;
  }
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
