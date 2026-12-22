<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let { painting }: { painting: boolean } = $props();
  const p = $derived(editor.preferences.prefs),
    g = $derived(editor.preferences.grid),
    z = $derived(editor.z),
    frame = $derived(editor.frame);
  const dx = $derived(g.width * z),
    dy = $derived(g.height * z);
  const step = $derived(Math.pow(2, Math.ceil(Math.log2(64 / z))));
  function ticks(origin: number, length: number) {
    const start = Math.floor(-origin / (step * z));
    return Array.from(
      { length: Math.ceil(length / (step * z)) + 2 },
      (_, i) => (i + start) * step,
    );
  }
  function lines(color: string) {
    return (
      "linear-gradient(" +
      color +
      " 1px,transparent 1px),linear-gradient(90deg," +
      color +
      " 1px,transparent 1px)"
    );
  }
  const grid = $derived.by(() => {
    const layers: string[] = [];
    const origin = frame.x + g.x * z + "px " + (frame.y + g.y * z) + "px";
    function add(scale: number, color: string) {
      if (Math.min(dx, dy) * scale < 4) return;
      const style = p.dots
        ? "radial-gradient(circle at 1px 1px," +
          color +
          " 1px,transparent 1.4px)"
        : lines(color);
      const pos = " " + origin + " / " + dx * scale + "px " + dy * scale + "px";
      layers.push(
        style.replace("),linear-gradient", ")" + pos + ",linear-gradient") +
          pos,
      );
    }
    if (g.subdivisions > 1) add(1 / g.subdivisions, p.color + "80");
    add(1, p.color);
    add(g.major, p.accent);
    return layers.reverse().join(",") || "none";
  });
  import type { Axis, Guide } from "$editor/Guides.svelte";
  const guides = $derived(editor.slots[editor.activeScene].guides);
  let editing = $state<Guide>();
  let moving = $state<Guide>();
  function start(event: PointerEvent, axis: Axis, line?: Guide) {
    event.stopPropagation();
    if (event.button !== 0) return;
    editing = undefined;
    const button = event.currentTarget as HTMLElement;
    const rect = button.parentElement!.getBoundingClientRect();
    const coordinate = (ev: PointerEvent) =>
      Math.round(
        ((axis === "x" ? ev.clientX - rect.left : ev.clientY - rect.top) -
          frame[axis]) /
          z,
      );
    const original = line?.value;
    if (!line) {
      p.guides = true;
      guides.lines.push({ axis, value: coordinate(event) });
      line = guides.lines.at(-1)!;
    }
    const active = line;
    moving = active;
    button.setPointerCapture(event.pointerId);
    button.onpointermove = (ev) => (active.value = coordinate(ev));
    button.onpointerup = (ev) => {
      button.onpointermove = null;
      button.onpointerup = null;
      moving = undefined;
      if (ev.type === "pointercancel") {
        if (original === undefined) guides.remove(active);
        else active.value = original;
      } else if (
        (axis === "x" ? ev.clientX - rect.left : ev.clientY - rect.top) < 18
      )
        guides.remove(active);
      button.onpointercancel = null;
    };
    button.onpointercancel = button.onpointerup;
  }
  const position = (line: Guide) => frame[line.axis] + line.value * z;
</script>

<div
  class="surface"
  style:left={-frame.x + "px"}
  style:top={-frame.y + "px"}
  style:width={frame.width + "px"}
  style:height={frame.height + "px"}
>
  {#if p.grid && !painting}<div
      class="grid"
      style:background={grid}
      style:opacity={p.opacity / 100}
    ></div>{/if}
  {#each editor.alignment as line}
    <div
      class="smart"
      style:left={line.axis === "x" ? position(line) + "px" : "0"}
      style:top={line.axis === "y" ? position(line) + "px" : "0"}
      style:width={line.axis === "x" ? "1px" : "100%"}
      style:height={line.axis === "y" ? "1px" : "100%"}
    ></div>
  {/each}
  {#if p.rulers}
    <button
      title="Drag down to create a horizontal guide"
      onpointerdown={(e) => start(e, "y")}
      class="ruler horizontal"
    >
      {#each ticks(frame.x, frame.width) as n}<span
          style:left={frame.x + n * z + "px"}
        >
          {n}
        </span>{/each}
    </button>
    <button
      title="Drag right to create a vertical guide"
      onpointerdown={(e) => start(e, "x")}
      class="ruler vertical"
    >
      {#each ticks(frame.y, frame.height) as n}<span
          style:top={frame.y + n * z + "px"}
        >
          {n}
        </span>{/each}
    </button>
  {/if}
  {#if p.guides}
    {#each guides.lines as line (line)}
      <button
        class={["guide", { column: line.axis === "x" }]}
        title="Double-click to edit guide"
        aria-label={line.axis + " guide " + line.value}
        style:left={line.axis === "x" ? position(line) + "px" : "0"}
        style:top={line.axis === "y" ? position(line) + "px" : "0"}
        onpointerdown={(e) => start(e, line.axis, line)}
        ondblclick={(e) => {
          e.stopPropagation();
          editing = line;
        }}
        onkeydown={(e) => {
          if (e.key === "Delete") {
            e.stopPropagation();
            guides.remove(line);
          }
          if (e.key === "Enter") editing = line;
        }}
      >
        {#if moving === line}<b>{line.value}</b>{/if}
      </button>
      {#if editing === line}
        <form
          style:left={line.axis === "x"
            ? Math.max(20, Math.min(position(line) + 6, frame.width - 155)) +
              "px"
            : "30px"}
          style:top={line.axis === "y"
            ? Math.max(20, Math.min(position(line) + 6, frame.height - 42)) +
              "px"
            : "30px"}
          onpointerdown={(e) => e.stopPropagation()}
          onsubmit={(e) => {
            e.preventDefault();
            line.value = Number(new FormData(e.currentTarget).get("value"));
            editing = undefined;
          }}
        >
          <input
            aria-label="Guide coordinate"
            name="value"
            type="number"
            step="any"
            required
            value={line.value}
            onkeydown={(e) => {
              if (e.key === "Escape") editing = undefined;
            }}
          />
          <button title="Apply coordinate">✓</button>
          <button
            type="button"
            title="Delete guide"
            onclick={() => {
              guides.remove(line);
              editing = undefined;
            }}
          >
            ×
          </button>
        </form>
      {/if}
    {/each}
  {/if}
</div>

<style>
  .smart {
    position: absolute;
    background: #ff65bb;
    z-index: 6;
  }
  .surface {
    position: absolute;
    overflow: hidden;
    pointer-events: none;
  }
  button.ruler,
  button.guide {
    pointer-events: auto;
    touch-action: none;
    border-radius: 0;
    padding: 0;
    min-height: 0;
    min-width: 0;
    display: block;
  }
  button.guide {
    position: absolute;
    z-index: 7;
    width: 100%;
    height: 7px;
    transform: translateY(-50%);
    cursor: ns-resize;
    background: linear-gradient(
      transparent 3px,
      #51d8ff 3px 4px,
      transparent 4px
    );
  }
  button.column {
    width: 7px;
    height: 100%;
    transform: translateX(-50%);
    cursor: ew-resize;
    background: linear-gradient(
      90deg,
      transparent 3px,
      #51d8ff 3px 4px,
      transparent 4px
    );
  }
  b,
  form {
    position: absolute;
    background: #202730;
    padding: 4px;
    color: #51d8ff;
  }
  b {
    left: 30px;
    top: 30px;
  }
  form {
    display: flex;
    pointer-events: auto;
    z-index: 10;
    gap: 4px;
  }
  input {
    width: 80px;
  }
  .horizontal {
    cursor: ns-resize;
  }
  .vertical {
    cursor: ew-resize;
  }
  .ruler {
    position: absolute;
    top: 0;
    left: 0;
    background: #191d25;
    color: #cbd5e3;
    font: 11px/1 monospace;
    overflow: hidden;
    z-index: 9;
  }
  .horizontal {
    width: 100%;
    height: 18px;
    border-bottom: 1px solid #424959;
  }
  .vertical {
    width: 18px;
    height: 100%;
    border-right: 1px solid #424959;
  }
  .ruler span {
    position: absolute;
    display: flex;
    align-items: center;
    padding-inline: 4px;
    pointer-events: none;
  }
  .horizontal span {
    top: 0;
    height: 100%;
    border-left: 1px solid #677284;
  }
  .vertical span {
    left: 0;
    width: 100%;
    writing-mode: vertical-rl;
    border-top: 1px solid #677284;
  }
</style>
