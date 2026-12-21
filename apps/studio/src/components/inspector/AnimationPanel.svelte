<script lang="ts">
  import { Accordion } from "@orbit/editor-ui";
  import { sequenceAt, type Playback, type Asset } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const { thumbnail } = useEditor().services.atlas;
  import {
    Play,
    Pause,
    Square,
    ChevronLeft,
    ChevronRight,
  } from "lucide-svelte";
  let {
    p,
    asset,
    time,
    playing,
    settings,
    change,
    keyAt,
    locked,
    reorder,
    toggle,
    stop,
    open,
  }: {
    p: Playback;
    asset: Asset;
    time: number;
    playing: boolean;
    settings?: Playback;
    keyAt: (k: "name" | "frame" | "speed", at?: number, frame?: number) => void;
    locked: boolean;
    change: (patch: Partial<Playback>) => void;
    reorder: (name: string, frames: string[]) => void;
    toggle: () => void;
    stop: () => void;
    open: () => void;
  } = $props();
  const state = $derived(sequenceAt(asset, settings ?? p, time));
  const list = $derived(state.frames);
  let moving = -1;
  function step(index: number) {
    if (
      (time > 0 && !settings) ||
      (p.cues.some((c) => c.time === 0) && !settings)
    ) {
      keyAt("frame", time, (index + list.length) % list.length);
      return;
    }
    change({ initial: (index + list.length) % list.length, autoPlay: false });
  }
  function move(index: number) {
    if (moving < 0 || moving === index) return;
    const next = [...list];
    next.splice(index, 0, ...next.splice(moving, 1));
    moving = -1;
    reorder(state.name, next);
  }
</script>

<Accordion title="Animated Sprite">
  <div class="keyActions">
    <button disabled={locked} onclick={() => keyAt("name")}>+ Animation</button>
    <button disabled={locked} onclick={() => keyAt("frame")}>+ Frame</button>
    <button disabled={locked} onclick={() => keyAt("speed")}>+ Speed</button>
  </div>
  <label>
    Animation<select
      aria-label="Animation"
      value={p.name}
      onchange={(e) => change({ name: e.currentTarget.value, initial: 0 })}
    >
      {#each Object.keys(asset.animations!) as name}<option>
          {name}
        </option>{/each}
    </select>
  </label>
  <div class="props">
    {#each ["fps", "speed", "start"] as key}
      <label>
        {key === "fps" ? "FPS" : key === "speed" ? "Speed" : "Start (s)"}<input
          type="number"
          min={key === "start" ? 0 : 0.01}
          step={key === "fps" ? 1 : 0.05}
          value={p[key as "fps"]}
          onchange={(e) =>
            change({
              [key]: Math.max(
                key === "start" ? 0 : 0.01,
                +e.currentTarget.value,
              ),
            })}
        />
      </label>
    {/each}
  </div>
  <div class="checks">
    {#each ["loop", "autoPlay", "pingPong", "reverse"] as flag}
      <label>
        <input
          type="checkbox"
          checked={p[flag as "loop"]}
          onchange={(e) => change({ [flag]: e.currentTarget.checked })}
        />{flag.replace(/([A-Z])/g, " $1")}
      </label>
    {/each}
  </div>
  <div class="controls">
    <button title="Previous frame" onclick={() => step(state.frame - 1)}>
      <ChevronLeft />
    </button>
    <button title="Preview animation" onclick={toggle}>
      {#if playing}<Pause />{:else}<Play />{/if}
    </button>
    <button title="Reset animation" onclick={stop}><Square /></button>
    <button title="Next frame" onclick={() => step(state.frame + 1)}>
      <ChevronRight />
    </button>
    <code>{state.frame + 1} / {state.frames.length}</code>
  </div>
  <small>{state.name} · {state.key}</small>
  <div class="strip">
    {#each list as name, index}
      <button
        title={name}
        draggable="true"
        class={{ active: index === state.frame }}
        onclick={() => step(index)}
        ondragstart={(e) => {
          moving = index;
          e.dataTransfer?.setData("orbit-order", String(index));
        }}
        ondragend={() => (moving = -1)}
        ondragover={(e) => e.preventDefault()}
        ondrop={(e) => {
          e.preventDefault();
          move(index);
        }}
      >
        <canvas
          class="thumb"
          {@attach thumbnail(
            asset.id,
            asset.frames!.find((f) => f.name === name)!,
          )}
        ></canvas>
      </button>
    {/each}
  </div>
  <small>Drag to reorder for all uses of {state.name}.</small>
  <button class="add" onclick={open}>+ Add frames</button>
</Accordion>

<style>
  .keyActions {
    display: flex;
    gap: 4px;
    margin-bottom: 10px;
  }
  .keyActions button {
    flex: 1;
    color: var(--mint);
    background: #203138;
    font-size: 11px;
    white-space: nowrap;
    padding: 6px 3px;
  }
  .keyActions button:hover {
    background: #265049;
  }
  .checks,
  .strip {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 4px;
  }
  .checks {
    margin: 10px 0;
  }
  .checks label {
    margin: 0;
  }
  .checks input {
    flex: none;
    width: 14px;
  }
  .strip {
    grid-template-columns: repeat(4, 1fr);
    max-height: 150px;
    overflow: auto;
    margin: 8px 0;
  }
  .strip button {
    height: 44px;
    min-width: 0;
    background: #12151c;
    padding: 2px;
    cursor: grab;
  }
  .strip button.active {
    border: 1px solid var(--mint);
    background: var(--sel);
  }
  .controls {
    display: flex;
    align-items: center;
  }
  code {
    margin-left: auto;
    font-size: 11px;
  }
</style>
