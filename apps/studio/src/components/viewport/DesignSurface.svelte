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
  {#if p.rulers}
    <div class="ruler horizontal">
      {#each ticks(frame.x, frame.width) as n}<span
          style:left={frame.x + n * z + "px"}
        >
          {n}
        </span>{/each}
    </div>
    <div class="ruler vertical">
      {#each ticks(frame.y, frame.height) as n}<span
          style:top={frame.y + n * z + "px"}
        >
          {n}
        </span>{/each}
    </div>
  {/if}
</div>

<style>
  .surface {
    position: absolute;
    overflow: hidden;
    pointer-events: none;
  }
  .ruler {
    position: absolute;
    top: 0;
    left: 0;
    background: #191d25;
    color: #b7c0ce;
    font: 10px monospace;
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
  span {
    position: absolute;
    padding: 2px 4px;
    border-left: 1px solid #677284;
  }
  .vertical span {
    writing-mode: vertical-rl;
    border-top: 1px solid #677284;
    border-left: none;
    padding: 4px 2px;
  }
</style>
