<script lang="ts">
  import { collisionKinds } from "@orbit/core";
  import { colors } from "./collision";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { matrix, world } from "$editor/scene";
  import { cellAt, stroke } from "../../tools/tileStroke";
  const editor = useEditor();
  const item = $derived(editor.obj!);
  const m = $derived(item.tilemap!);
  const w = $derived(m.columns * m.size),
    h = $derived(m.rows * (m.height ?? m.size));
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
  const brush = $derived.by(() => {
    if (
      editor.tiles.collision ||
      editor.tiles.tool === "Eraser" ||
      editor.tiles.tool === "Select"
    )
      return;
    const frame = editor.tileRegions.find((f) => f.name === editor.tileFrame);
    if (!frame) return;
    const canvas = document.createElement("canvas");
    editor.services.atlas.thumbnail(item.asset, frame)(canvas);
    return canvas.toDataURL();
  });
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
    preview = path(indices);
  }
  function path(indices: Iterable<number>) {
    return Array.from(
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
    draft = stroke(
      editor.tiles.collision
        ? { ...m, cells: m.collisions ?? Array(m.cells.length).fill(null) }
        : m,
      editor.tiles.tool,
      i,
    );
    draw(draft.cells);
  }
  function move(e: PointerEvent) {
    const i = index(e);
    editor.tiles.hover = i;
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
    if (editor.tiles.tool === "Select")
      editor.tiles.selection = [...draft.cells];
    else
      editor.paintCells(
        draft.cells,
        editor.tiles.tool === "Eraser" ? null : editor.tileFrame,
      );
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
  preserveAspectRatio="none"
  viewBox={"0 0 " + m.columns + " " + m.rows}
  onpointerdown={start}
  onpointermove={move}
  onpointerleave={() => {
    editor.tiles.hover = -1;
    if (!draft) cancel();
  }}
  onpointerup={finish}
  onpointercancel={cancel}
  onlostpointercapture={cancel}
  ondblclick={(e) => e.stopPropagation()}
>
  {#if editor.tiles.grid}
    <defs>
      <pattern id="cellGrid" width="1" height="1" patternUnits="userSpaceOnUse">
        <path
          d="M0 1V0H1"
          fill="none"
          stroke="#c8eaff66"
          stroke-width={1.6 / (m.size * editor.z)}
        />
      </pattern>
    </defs>
    <rect width={m.columns} height={m.rows} fill="url(#cellGrid)" />
  {/if}
  {#if editor.tiles.collision && m.collisions}
    {#each collisionKinds as kind}
      <path
        data-collision={kind}
        d={m.collisions
          .flatMap((v, i) =>
            v === kind
              ? [
                  "M" +
                    (i % m.columns) +
                    " " +
                    Math.floor(i / m.columns) +
                    (kind === "One-way" ? "h1v0.18h-1Z" : "h1v1h-1Z"),
                ]
              : [],
          )
          .join("")}
        stroke={colors[kind]}
        fill={colors[kind]}
        fill-opacity={kind === "One-way" ? 0.85 : 0.36}
        stroke-width="0.045"
      />
    {/each}{/if}
  {#if editor.tiles.selection.length}<path
      d={path(editor.tiles.selection)}
      fill="#fbc86244"
      stroke="#ffcf70"
      stroke-width={1 / (m.size * editor.z)}
    />{/if}
  {#if brush && preview}
    <defs>
      <pattern
        id="tileBrush"
        width="1"
        height="1"
        patternUnits="userSpaceOnUse"
      >
        <image href={brush} width="1" height="1" preserveAspectRatio="none" />
      </pattern>
    </defs>
    <path d={preview} fill="url(#tileBrush)" opacity="0.85" />
  {/if}
  <path
    d={preview}
    fill={editor.tiles.tool === "Eraser"
      ? "#ff647977"
      : editor.tiles.collision
        ? colors[editor.tiles.kind] + "99"
        : "#61ffda42"}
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
