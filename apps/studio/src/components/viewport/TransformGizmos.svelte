<script lang="ts">
  import { Crosshair } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { bounds } = editor.services.renderer;
</script>

{#if editor.ready && (!editor.preview || editor.timelineEdit)}
  {#each editor.outlines.filter((o) => o.width || o.height) as o}
    <div
      class="bounds"
      style:left={o.left * editor.z + "px"}
      style:top={o.top * editor.z + "px"}
      style:width={Math.max(1, o.width * editor.z) + "px"}
      style:height={Math.max(1, o.height * editor.z) + "px"}
      style:transform={o.css}
    >
      {#if !editor.hand && !editor.blocked(o.i) && editor.chosen.length === 1 && (editor.tool === "r" || editor.tool === "v") && o.width && o.height}
        {#each editor.handles as h}
          {#if h.x && h.y}
            <button
              class="rotateZone"
              aria-label={"Rotate " + h.dir}
              title={"Rotate · Shift snaps to " +
                editor.preferences.prefs.angle +
                "°"}
              style:left={"calc(" + (h.x + 1) * 50 + "% + " + h.x * 12 + "px)"}
              style:top={"calc(" + (h.y + 1) * 50 + "% + " + h.y * 12 + "px)"}
              onpointerdown={(e) => editor.gesture(e, "e")}
            >
              ↻
            </button>
          {/if}
          <button
            class="scaleHandle"
            aria-label={"Resize " + h.dir}
            title={editor.keyPose
              ? "Key uniform scale"
              : h.x && h.y
                ? "Scale X & Y · Shift locks ratio"
                : h.x
                  ? "Scale X"
                  : "Scale Y"}
            style:cursor={h.dir + "-resize"}
            style:left={(h.x + 1) * 50 + "%"}
            style:top={(h.y + 1) * 50 + "%"}
            onpointerdown={(e) =>
              editor.keyPose
                ? editor.gesture(e, "r")
                : editor.resize(e, o.i, h)}
          ></button>
        {/each}
      {:else}<em></em><em></em><em></em><em></em>{/if}
    </div>
  {/each}
  {#each editor.outlines as o}
    {#if !o.i.group}
      <div
        class={[
          "anchorDot",
          {
            coincident:
              !editor.hand &&
              !editor.chosen.some(editor.blocked) &&
              o === editor.outlines.at(-1) &&
              editor.tool !== "v" &&
              Math.hypot(o.anchor.x - o.w.x, o.anchor.y - o.w.y) * editor.z <
                14,
          },
        ]}
        role="img"
        aria-label={"Anchor · " + o.i.name}
        style:left={o.anchor.x * editor.z + "px"}
        style:top={o.anchor.y * editor.z + "px"}
      ></div>
    {/if}
  {/each}
  {#if editor.outlines.length && !editor.hand && !editor.chosen.some(editor.blocked)}
    <div
      class="gizmo"
      style:left={editor.outlines.at(-1)!.w.x * editor.z + "px"}
      style:top={editor.outlines.at(-1)!.w.y * editor.z + "px"}
    >
      {#if editor.tool === "w"}
        <button
          class="axisX"
          title="Move X"
          onpointerdown={(e) => editor.gesture(e, "x")}
        >
          →
        </button>
        <button
          class="axisY"
          title="Move Y"
          onpointerdown={(e) => editor.gesture(e, "y")}
        >
          ↑
        </button>
      {:else if editor.tool === "e"}
        <button
          class="ring"
          title="Drag to rotate"
          onpointerdown={(e) => editor.gesture(e, "e")}
        ></button>
      {/if}
      {#if !editor.keyPose && editor.chosen.length === 1 && (editor.tool === "r" || editor.tool === "p")}
        <button
          class="pivot editPivot"
          title="Drag pivot · Double-click to reset"
          onpointerdown={(e) => editor.pivotDrag(e, editor.chosen[0])}
          ondblclick={() => editor.setPivot(editor.chosen[0], 0, 0)}
        >
          <Crosshair />
        </button>
      {:else if editor.tool !== "v" || editor.obj?.group}
        <button
          class="pivot"
          title="Move selection"
          onpointerdown={(e) => editor.gesture(e, "w")}
        ></button>
      {/if}
    </div>
  {/if}
{/if}

<style>
  .bounds {
    transform-origin: 0 0;
    pointer-events: none;
    position: absolute;
    outline: 1px solid var(--mint);
  }
  .anchorDot {
    position: absolute;
    pointer-events: none;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    width: 11px;
    height: 11px;
    background: #ff3595;
    border: 2px solid white;
    box-shadow:
      0 0 0 1.5px #311229,
      0 0 6px #ff3595aa;
  }
  .anchorDot.coincident {
    width: 28px;
    height: 28px;
    background: transparent;
    border: 3px solid #ff459e;
    box-shadow:
      0 0 0 1px #311229,
      inset 0 0 0 1px #311229;
  }
  .gizmo {
    position: absolute;
    pointer-events: none;
  }
  .gizmo button {
    position: absolute;
    pointer-events: auto;
    padding: 0;
    touch-action: none;
  }
  .gizmo .pivot {
    width: 14px;
    height: 14px;
    border: 2px solid white;
    border-radius: 50%;
    background: #24bd96;
    transform: translate(-50%, -50%);
    cursor: move;
  }
  .axisX,
  .axisY {
    font-size: 26px;
    line-height: 22px;
    background: #141823aa;
  }
  .axisX {
    left: 8px;
    top: -11px;
    width: 52px;
    color: #ff7588;
    cursor: ew-resize;
  }
  .axisY {
    left: -11px;
    bottom: 8px;
    width: 22px;
    height: 52px;
    color: var(--mint);
    cursor: ns-resize;
  }
  .gizmo .ring {
    transform: translate(-50%, -50%);
    border: 2px solid #ffd778;
    border-radius: 50%;
    width: 108px;
    height: 108px;
    cursor: grab;
  }
  .gizmo button.ring:hover {
    background: #ffd77816;
  }
  .bounds button {
    pointer-events: auto;
    position: absolute;
    touch-action: none;
    padding: 0;
    transform: translate(-50%, -50%);
  }
  .bounds .scaleHandle {
    width: 11px;
    height: 11px;
    border: 1px solid #00947e;
    border-radius: 2px;
    background: #fff;
  }
  .bounds .scaleHandle:hover {
    background: var(--mint);
  }
  .bounds .rotateZone {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    color: transparent;
    cursor: grab;
  }
  .bounds .rotateZone:hover {
    color: #ffdc7b;
    background: #242638;
  }
  .gizmo button.editPivot {
    width: 20px;
    height: 20px;
    border: 1px solid #171c29;
    background: #ffdc7b;
    color: #13161f;
    cursor: crosshair;
  }
</style>
