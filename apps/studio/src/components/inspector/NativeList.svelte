<script lang="ts">
  import {
    nativeRegistry,
    makeNative,
    type NativeComponent,
  } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const list = $derived(editor.obj?.nativeComponents ?? []);
  function replace(c: NativeComponent, next?: NativeComponent) {
    editor.edit({
      nativeComponents: list.flatMap((n) =>
        n !== c ? [n] : next ? [next] : [],
      ),
    });
  }
  function unit(key: string) {
    return key === "friction" || key === "restitution";
  }
  const fields: Record<string, string> = {
    dynamic: "Dynamic",
    gravityScale: "Gravity scale",
    velocityX: "Velocity X (px/s)",
    velocityY: "Velocity Y (px/s)",
    width: "Box width",
    height: "Box height",
    friction: "Friction",
    restitution: "Restitution",
    sensor: "Sensor",
  };
  function patch(c: NativeComponent, k: string, value: boolean | number) {
    replace(c, {
      ...c,
      properties: { ...c.properties, [k]: value },
    } as NativeComponent);
  }
  const labels = {
    factorX: "Parallax X",
    factorY: "Parallax Y",
    offsetX: "Offset X",
    offsetY: "Offset Y",
  };
</script>

{#each list as c (c.type)}
  <details open>
    <summary>{nativeRegistry[c.type].label}</summary>
    <div class="propertyRows">
      <label>
        Enabled<input
          type="checkbox"
          aria-label={"Enable " + nativeRegistry[c.type].label}
          checked={c.enabled}
          onchange={() => replace(c, { ...c, enabled: !c.enabled })}
        />
      </label>
      {#if c.type === "orbit.particles"}<button
          onclick={() => (editor.panel = "Particles")}
        >
          Open Particle Editor
        </button>{:else if c.type === "orbit.parallax"}
        {#each Object.entries(labels) as [k, label]}
          <label>
            {label}<input
              type="number"
              step={k.startsWith("factor") ? 0.05 : 1}
              min={k.startsWith("factor") ? 0 : undefined}
              max={k.startsWith("factor") ? 4 : undefined}
              value={c.properties[k as keyof typeof labels]}
              onchange={(e) =>
                replace(c, {
                  ...c,
                  properties: {
                    ...c.properties,
                    [k]: e.currentTarget.valueAsNumber,
                  },
                } as NativeComponent)}
            />
          </label>
        {/each}
      {:else if c.type === "orbit.rigidbody2d" || c.type === "orbit.collider2d"}
        {#if editor.obj?.tilemap}<small>
            Uses painted collision cells.
          </small>{:else if c.type === "orbit.collider2d"}<small>
            Box centered on pivot · axis aligned
          </small>{/if}
        {#each Object.entries(c.properties) as [key, value]}
          {#if !editor.obj?.tilemap || !["width", "height"].includes(key)}
            <label>
              {fields[key]}
              {#if typeof value === "boolean"}<input
                  type="checkbox"
                  checked={value}
                  onchange={(e) => patch(c, key, e.currentTarget.checked)}
                />
              {:else}
                <input
                  type="number"
                  step="any"
                  min={unit(key)
                    ? 0
                    : key === "width" || key === "height"
                      ? 0.01
                      : -10000}
                  max={unit(key) ? 1 : 10000}
                  {value}
                  onchange={(e) => {
                    const el = e.currentTarget;
                    if (!el.value || !el.validity.valid)
                      el.value = String(value);
                    else patch(c, key, el.valueAsNumber);
                  }}
                />
              {/if}
            </label>
          {/if}
        {/each}
      {/if}
    </div>
    <div class="actions">
      <button onclick={() => replace(c, makeNative(c.type))}>Reset</button>
      <button onclick={() => (editor.nativeClipboard = structuredClone(c))}>
        Copy
      </button>
      <button
        disabled={editor.nativeClipboard?.type !== c.type}
        onclick={() => replace(c, structuredClone(editor.nativeClipboard!))}
      >
        Paste
      </button>
      <button
        aria-label={"Remove " + nativeRegistry[c.type].label}
        onclick={() => replace(c)}
      >
        Remove
      </button>
    </div>
  </details>
{/each}

<style>
  details {
    container-type: inline-size;
    border: 1px solid #383d49;
    border-radius: 6px;
    padding: 8px;
    margin-bottom: 8px;
  }
  summary {
    cursor: pointer;
    color: var(--mint);
  }
  .propertyRows {
    margin: 8px 0 10px;
    gap: 8px;
  }
  .propertyRows > button {
    min-height: 34px;
  }
  .actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }
  @container (min-width: 278px) {
    .actions {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
  button {
    width: 100%;
    justify-content: center;
    min-height: 28px;
    font-size: 12px;
    background: #303640;
    padding: 5px;
  }
</style>
