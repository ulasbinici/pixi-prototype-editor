<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import TilePalette from "../tiles/TilePalette.svelte";
  import ParticleEditor from "../particles/ParticleEditor.svelte";
  import {
    GripHorizontal,
    X,
    Minus,
    ChevronDown,
    Sparkles,
    Grid2x2,
  } from "lucide-svelte";
  const editor = useEditor();
  let w = $state(window.innerWidth),
    h = $state(window.innerHeight);
  let left = $state<number>(),
    top = $state(100),
    collapsed = $state(false);
  const width = 310;
  const height = $derived(Math.min(575, h - 115));
  const x = $derived(
    Math.max(
      0,
      Math.min(
        w - width,
        left ?? w - Math.min(305, Math.max(w * 0.2, 237)) - width - 8,
      ),
    ),
  );
  const y = $derived(
    Math.max(0, Math.min(top, h - (collapsed ? 40 : height) - 8)),
  );
  function move(e: PointerEvent) {
    if (e.button !== 0) return;
    e.preventDefault();
    const a = x - e.clientX,
      b = y - e.clientY;
    editor.drag = (m) => {
      left = m.clientX + a;
      top = m.clientY + b;
    };
  }
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} />
<div
  class="floating"
  style:left={x + "px"}
  style:top={y + "px"}
  style:width={width + "px"}
  style:max-height={height + "px"}
>
  <div class="title">
    <button
      class="grip"
      title="Move panel"
      onpointerdown={move}
      ondblclick={() => {
        left = undefined;
        top = 100;
      }}
    >
      <GripHorizontal />{#if editor.panel === "Particles"}<Sparkles />Particle
        Editor{:else}<Grid2x2 />Tile Palette{/if}
    </button>
    <button
      title={collapsed ? "Expand panel" : "Collapse panel"}
      onclick={() => (collapsed = !collapsed)}
    >
      {#if collapsed}<ChevronDown />{:else}<Minus />{/if}
    </button>
    <button
      title="Close panel"
      onclick={() => {
        editor.panel = undefined;
        editor.stop();
      }}
    >
      <X />
    </button>
  </div>
  <div class="content" hidden={collapsed}>
    {#if editor.panel === "Particles"}<ParticleEditor />{:else}<TilePalette
      />{/if}
  </div>
</div>

<style>
  .floating {
    position: fixed;
    display: flex;
    flex-direction: column;
    z-index: 15;
    border: 1px solid #424b5a;
    border-radius: 10px;
    background: #1c2029;
    box-shadow: 0 10px 38px #0009;
    overflow: hidden;
  }
  .title {
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--line);
    background: #252b36;
    padding: 2px 5px;
  }
  .grip {
    flex: 1;
    justify-content: flex-start;
    font-weight: 600;
    font-size: 13px;
    color: var(--mint);
    cursor: move;
    touch-action: none;
  }
  button :global(svg) {
    width: 16px;
    height: 16px;
  }
  .content {
    scroll-padding-top: 150px;
    overflow: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }
</style>
