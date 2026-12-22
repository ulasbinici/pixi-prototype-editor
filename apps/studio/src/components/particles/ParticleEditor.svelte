<script lang="ts">
  import BehaviorList from "./BehaviorList.svelte";
  import { normalizeEmitter } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  import {
    particleLimits,
    particlePresets,
    particleEnd,
    checkEmitter,
    type EmitterSettings,
  } from "@orbit/core";
  import { saveBlob } from "../../services/project/files";
  import { Download, Upload, Play, Pause, Plus, Square } from "lucide-svelte";
  const editor = useEditor();
  const owner = $derived(editor.obj);
  const component = $derived(
    owner?.nativeComponents?.find((c) => c.type === "orbit.particles"),
  );
  const p = $derived(component?.properties);
  const images = $derived(editor.s.assets.filter((a) => !a.spine));
  const sheet = $derived(images.find((a) => a.id === p?.texture));
  const sections = [
    {
      name: "Emission",
      keys: ["start", "duration", "rate", "burst", "life"],
    },
    {
      name: "Spawn origin & direction",
      keys: ["offsetX", "offsetY", "angle", "spread"],
    },
  ] as const;
  const labels = {
    offsetX: "Offset X",
    offsetY: "Offset Y",
    start: "Start (s)",
    duration: "Duration (s)",
    life: "Lifetime (s)",
    rate: "Rate / s",
    burst: "Burst",
    seed: "Seed",
    angle: "Angle (°)",
    spread: "Spread (°)",
  };

  let file = $state<HTMLInputElement>();
  let error = $state("");
  function apply(next: EmitterSettings) {
    if (!component || !owner) return;
    try {
      checkEmitter(next, editor.s.assets);
      error = "";
      const time = editor.time;
      editor.edit({
        nativeComponents: owner.nativeComponents!.map((c) =>
          c === component ? { ...component, properties: next } : c,
        ),
      });
      if (component.enabled)
        editor.seek(
          time > next.start && time < particleEnd(next)
            ? time
            : next.start + Math.min(next.life * 0.45, next.duration * 0.7),
        );
    } catch (e) {
      error = String(e);
    }
  }
  function change(
    key: keyof EmitterSettings,
    value: number | string | boolean,
  ) {
    if (p) apply({ ...p, [key]: value });
  }
  function numeric(key: keyof typeof particleLimits, el: HTMLInputElement) {
    if (!el.value || !el.validity.valid) {
      el.value = String(p![key]);
      return;
    }
    change(key, el.valueAsNumber);
  }
  function save() {
    if (!p) return;
    saveBlob(
      "effect.particle.json",
      new Blob(
        [
          JSON.stringify(
            { version: 2, settings: { ...p, texture: sheet?.path ?? "" } },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
  }
  async function load() {
    if (!file) return;
    const f = file.files?.[0],
      target = owner;
    file.value = "";
    if (!f) return;
    try {
      if (f.size > 32768) throw Error("Preset too large");
      const data = JSON.parse(await f.text());
      if (target !== editor.obj) return;
      if (data.version !== 1 && data.version !== 2)
        throw Error("Unsupported preset");
      const next = normalizeEmitter(data.settings);
      checkEmitter(next);
      if (next.texture) {
        const a = images.find((a) => a.path === next.texture);
        if (!a) throw Error("Import " + next.texture + " first");
        next.texture = a.id;
      }
      apply(next);
    } catch (e) {
      error = String(e);
    }
  }
</script>

<section aria-label="Particle Editor">
  {#if p && component && owner}
    <div class="controls">
      <strong>{owner.name}</strong>
      {#if !component.enabled}<button
          onclick={() =>
            editor.edit({
              nativeComponents: owner.nativeComponents!.map((c) =>
                c === component ? { ...component, enabled: true } : c,
              ),
            })}
        >
          Enable emitter
        </button>{/if}
      <button
        title="Preview particles"
        disabled={!component.enabled}
        onclick={() => editor.toggle(false)}
      >
        {#if editor.playing}<Pause />{:else}<Play />{/if}
      </button>
      <button title="Stop particle preview" onclick={editor.stop}>
        <Square />
      </button>
      <input
        class="scrub"
        aria-label="Particle time"
        type="range"
        min="0"
        max={editor.end || 1}
        step="0.01"
        value={editor.time}
        oninput={(e) => editor.seek(e.currentTarget.valueAsNumber)}
      />
      <code>{editor.time.toFixed(2)}s</code>
      <select
        aria-label="Particle preset"
        onchange={(e) => {
          const el = e.currentTarget;
          const preset =
            particlePresets[el.value as keyof typeof particlePresets];
          if (preset)
            apply({
              ...structuredClone(preset),
              offsetX: p.offsetX,
              offsetY: p.offsetY,
              texture: p.texture,
              frame: p.frame,
            });
          el.value = "";
        }}
      >
        <option value="">Presets…</option>
        {#each Object.keys(particlePresets) as name}<option>
            {name}
          </option>{/each}
      </select>
      <button onclick={save}><Download />Save preset</button><button
        onclick={() => file?.click()}
      >
        <Upload />Load preset
      </button>
      <input
        hidden
        type="file"
        accept=".json"
        bind:this={file}
        onchange={load}
      />
    </div>
    {#if error}<p role="alert">{error}</p>{/if}
    <div class="columns">
      <BehaviorList
        list={p.behaviors}
        change={(behaviors) => apply({ ...p, behaviors })}
      >
        <details open>
          <summary>Source</summary>
          <select
            aria-label="Particle texture"
            value={p.texture}
            onchange={(e) => {
              const texture = e.currentTarget.value;
              apply({
                ...p,
                texture,
                frame:
                  images.find((a) => a.id === texture)?.frames?.[0]?.name ?? "",
              });
            }}
          >
            <option value="">White square</option>{#each images as a}<option
                value={a.id}
              >
                {a.name}
              </option>{/each}
          </select>
          {#if sheet?.frames}<select
              aria-label="Particle frame"
              value={p.frame}
              onchange={(e) => change("frame", e.currentTarget.value)}
            >
              {#each sheet.frames as f}<option>{f.name}</option>{/each}
            </select>{/if}
          <label>
            Loop<input
              type="checkbox"
              checked={p.loop}
              onchange={(e) => change("loop", e.currentTarget.checked)}
            />
          </label>

          <label>
            Seed<input
              type="number"
              min="1"
              max="2147483647"
              step="1"
              value={p.seed}
              onchange={(e) => numeric("seed", e.currentTarget)}
            />
          </label>
        </details>
        {#each sections as group}
          <details open={group.name === "Emission"}>
            <summary>{group.name}</summary>
            {#each group.keys as key}
              <label>
                {labels[key]}<input
                  type="number"
                  min={particleLimits[key][0]}
                  max={particleLimits[key][1]}
                  step={["seed", "burst", "rate"].includes(key) ? 1 : "any"}
                  value={p[key]}
                  onchange={(e) => numeric(key, e.currentTarget)}
                />
              </label>
            {/each}
          </details>
        {/each}
      </BehaviorList>
    </div>
  {:else}<div class="emitter-actions">
      {#if owner}<button onclick={() => editor.addEmitter(false)}>
          Add Particle Emitter to {owner.name}
        </button>{/if}
      <button onclick={() => editor.addEmitter(true)}>
        <Plus />New Particle Emitter
      </button>
    </div>
  {/if}
</section>

<style>
  section {
    display: block;
    font-size: 12px;
    overflow: visible;
    padding: 0 12px 12px;
    background: transparent;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 10px 0;
    flex-wrap: wrap;
    position: sticky;
    top: 0;
    background: #1c2029;
    z-index: 1;
  }
  .emitter-actions {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    padding-top: 12px;
  }
  .emitter-actions button {
    justify-content: center;
    min-height: 34px;
    height: auto;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .emitter-actions button:last-child {
    color: var(--mint);
    border: 1px dashed #49766e;
    background: #203738;
  }
  .emitter-actions button:last-child:hover {
    background: #28504c;
  }
  strong {
    width: 100%;
    font-size: 13px;
    color: var(--mint);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .scrub {
    flex: 1;
    min-width: 60px;
  }
  .controls select {
    flex: none;
    width: 100%;
  }
  button {
    display: flex;
    gap: 4px;
    background: #303640;
    font-size: 12px;
    padding: 6px 8px;
  }
  button :global(svg) {
    width: 14px;
    height: 14px;
  }
  details {
    border-top: 1px solid var(--line);
    padding: 3px 0;
  }
  summary {
    cursor: pointer;
    line-height: 27px;
    min-height: 28px;
    margin: 0;
    color: var(--mint);
  }
  label {
    justify-content: space-between;
    margin: 5px 0;
    text-transform: none;
  }
  select,
  input[type="number"] {
    padding: 4px;
    height: 26px;
  }
  input[type="number"] {
    max-width: 48%;
  }
  input[type="checkbox"] {
    flex: none;
    width: 16px;
  }
  p {
    color: #ffa67c;
  }
</style>
