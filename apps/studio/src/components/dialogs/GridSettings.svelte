<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import Modal from "../ui/Modal.svelte";
  import { world, matrix } from "$editor/scene";
  const e = useEditor();
  let linked = $state(false);
  const { close }: { close: () => void } = $props();
  const g = $derived(e.preferences.grid),
    p = $derived(e.preferences.prefs);
  const before = { ...e.preferences.grid },
    local = { ...e.preferences.prefs };
  function cancel() {
    e.preferences.set(before);
    Object.assign(p, local);
    close();
  }
  function match() {
    if (!e.obj?.tilemap) return;
    const item = world(e.s, e.obj.id),
      map = e.obj.tilemap;
    g.width = map.size * Math.abs(item.scale * (item.stretchX ?? 1));
    g.height =
      (map.height ?? map.size) * Math.abs(item.scale * (item.stretchY ?? 1));
    const origin = matrix(item).apply({
      x: -e.obj.anchorX * map.size * map.columns,
      y: -e.obj.anchorY * (map.height ?? map.size) * map.rows,
    });
    g.x = origin.x;
    g.y = origin.y;
    g.subdivisions = 1;
  }
</script>

<Modal title="Grid & snapping" action="Done" {cancel} accept={close}>
  {#snippet extra()}<button onclick={() => e.preferences.reset()}>
      Reset defaults
    </button>{/snippet}
  <div class="settings">
    <label>Show grid<input type="checkbox" bind:checked={p.grid} /></label>
    <label>Snap to grid<input type="checkbox" bind:checked={p.snap} /></label>
    <label>
      Lock aspect ratio<input type="checkbox" bind:checked={linked} />
    </label>
    <div class="sizes">
      {#each [8, 16, 32, 64, 128, 256] as n}<button
          class={{ chosen: g.width === n && g.height === n }}
          onclick={() => {
            g.width = g.height = n;
          }}
        >
          {n}
        </button>{/each}
    </div>
    {#if e.obj?.tilemap}<button onclick={match}>
        Match selected tilemap
      </button>{/if}
    {#each ["width", "height", "x", "y", "subdivisions", "major"] as key, i}
      <label>
        {[
          "Cell width",
          "Cell height",
          "Offset X",
          "Offset Y",
          "Subdivisions",
          "Major line every",
        ][i]}<input
          type="number"
          min={i === 2 || i === 3 ? -100000 : 1}
          max={i > 3 ? 64 : 100000}
          value={g[key as keyof typeof g]}
          onchange={(ev) => {
            const input = ev.currentTarget;
            const n = Math.max(
              +input.min,
              Math.min(+input.max, Math.round(+input.value)),
            );
            if (linked && i < 2) {
              const other = i === 0 ? "height" : "width";
              g[other] = Math.max(
                1,
                Math.min(
                  100000,
                  Math.round((g[other] * n) / g[key as keyof typeof g]),
                ),
              );
            }
            g[key as keyof typeof g] = n;
            input.value = String(n);
          }}
        />
      </label>
    {/each}
    <label>
      Grid style<select bind:value={p.dots}>
        <option value={false}>Lines</option><option value={true}>Dots</option>
      </select>
    </label>
    <label>Grid color<input type="color" bind:value={p.color} /></label>
    <label>Major color<input type="color" bind:value={p.accent} /></label>
    <label>
      Opacity · {p.opacity}%<input
        type="range"
        min="1"
        max="100"
        bind:value={p.opacity}
      />
    </label>
    <label>
      Rotation step (°)<input
        type="number"
        min="1"
        max="180"
        value={p.angle}
        onchange={(ev) =>
          (p.angle = Math.max(1, Math.min(180, +ev.currentTarget.value)))}
      />
    </label>
    <small>Alt bypasses snapping. Shift snaps rotation.</small>
  </div>
</Modal>

<style>
  .settings {
    display: grid;
    gap: 7px;
  }
  label {
    display: grid;
    grid-template-columns: 42% minmax(0, 1fr);
  }
  input[type="checkbox"] {
    width: 16px;
    justify-self: start;
    margin: 0;
  }
  .sizes {
    display: flex;
    gap: 4px;
  }
  .sizes button {
    flex: 1;
    background: #303745;
  }
  .sizes .chosen {
    background: #19443f;
    color: var(--mint);
  }
  small {
    color: var(--dim);
  }
</style>
