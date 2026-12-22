<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import { matrix, world } from "$editor/scene";
  import { cellAt, stroke } from "../../tools/tileStroke";
  const editor = useEditor();
  const item = $derived(editor.obj!);
  const m = $derived(item.tilemap!);
  const w = $derived(m.columns * m.size),
    h = $derived(m.rows * m.size);
  const transform = $derived(matrix(world(editor.s, item.id)));
  const css = $derived.by(() => {
    const { a, b, c, d } = transform,
      p = transform.apply({ x: -item.anchorX * w, y: -item.anchorY * h });
    return (
      "matrix(" + [a, b, c, d, p.x * editor.z, p.y * editor.z].join(",") + ")"
    );
  });
  let draft: ReturnType<typeof stroke> | undefined;
  let pointer = -1;
  let preview = $state("");
  function index(e: PointerEvent) {
    const rect = editor.stage.getBoundingClientRect();
    const p = transform.applyInverse({
      x: (e.clientX - rect.left) / editor.z,
      y: (e.clientY - rect.top) / editor.z,
    });
    return cellAt(m, p.x + item.anchorX * w, p.y + item.anchorY * h);
  }
  function draw(indices: Iterable<number>) {
    preview = Array.from(
      indices,
      (i) =>
        "M" + (i % m.columns) + " " + Math.floor(i / m.columns) + "h1v1h-1Z",
    ).join("");
  }
  function start(e: PointerEvent) {
    if (e.button !== 0 || draft) return;
    e.stopPropagation();
    const i = index(e);
    if (i < 0) return;
    pointer = e.pointerId;
    (e.currentTarget as SVGSVGElement).setPointerCapture(pointer);
    draft = stroke(m, editor.tiles.tool, i);
    draw(draft.cells);
  }
  function move(e: PointerEvent) {
    const i = index(e);
    if (!draft) draw(i < 0 ? [] : [i]);
    else if (pointer === e.pointerId) {
      draft.visit(i);
      draw(draft.cells);
    }
  }
  function cancel() {
    draft = undefined;
    preview = "";
    pointer = -1;
  }
  function finish(e: PointerEvent) {
    if (!draft || pointer !== e.pointerId) return;
    draft.visit(index(e));
    const value = editor.tiles.tool === "Eraser" ? null : editor.tileFrame;
    if (value !== undefined) {
      const cells = m.cells.slice();
      let changed = false;
      for (const i of draft.cells)
        if (cells[i] !== value) {
          cells[i] = value;
          changed = true;
        }
      if (changed) editor.edit({ tilemap: { ...m, cells } });
    }
    cancel();
  }
</script>

<svg
  role="application"
  aria-label="Tile painting surface"
  class="paint"
  style:transform={css}
  style:width={w * editor.z + "px"}
  style:height={h * editor.z + "px"}
  viewBox={"0 0 " + m.columns + " " + m.rows}
  onpointerdown={start}
  onpointermove={move}
  onpointerleave={() => {
    if (!draft) cancel();
  }}
  onpointerup={finish}
  onpointercancel={cancel}
  ondblclick={(e) => e.stopPropagation()}
>
  <path
    d={preview}
    fill={editor.tiles.tool === "Eraser" ? "#ff647977" : "#61ffda66"}
  />
</svg>

<style>
  svg.paint {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
    pointer-events: auto;
    touch-action: none;
    cursor: crosshair;
    outline: 1px solid #64eac0;
    width: auto;
    height: auto;
    z-index: 3;
  }
</style>
