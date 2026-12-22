<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import {
    particleLimits,
    particlePresets,
    particleEnd,
    checkEmitter,
    type EmitterSettings,
  } from "@orbit/core";
  import { saveBlob } from "../../services/project/files";
  import { Download, Upload, Play, Pause, Square } from "lucide-svelte";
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
    { name: "Motion", keys: ["angle", "spread", "speed", "gravity", "spin"] },
  ] as const;
  const labels = {
    start: "Start (s)",
    duration: "Duration (s)",
    life: "Lifetime (s)",
    rate: "Rate / s",
    burst: "Burst",
    seed: "Seed",
    angle: "Angle (°)",
    spread: "Spread (°)",
    speed: "Speed (px/s)",
    gravity: "Gravity (px/s²)",
    spin: "Spin (°/s)",
  };
  const stops = ["Start", "Mid", "End"] as const;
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
            { version: 1, settings: { ...p, texture: sheet?.path ?? "" } },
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
      if (data.version !== 1) throw Error("Unsupported preset");
      const next = data.settings;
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
          if (preset) apply({ ...preset, texture: p.texture, frame: p.frame });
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
      <div>
        <h4>Source</h4>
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
          Additive<input
            type="checkbox"
            checked={p.additive}
            onchange={(e) => change("additive", e.currentTarget.checked)}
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
      </div>
      {#each sections as group}
        <div>
          <h4>{group.name}</h4>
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
        </div>
      {/each}
      <div>
        <h4>Over lifetime</h4>
        <div class="curve">
          <span></span>{#each stops as stop}<span>{stop}</span>{/each}
          <span>Color</span>{#each stops as stop}<input
              type="color"
              aria-label={"Color " + stop}
              value={p[`color${stop}`]}
              onchange={(e) => change(`color${stop}`, e.currentTarget.value)}
            />{/each}
          {#each ["size", "alpha"] as prop}<span>
              {prop === "size" ? "Size" : "Alpha"}
            </span>
            {#each stops as stop}<input
                type="number"
                min="0"
                max={prop === "size" ? 512 : 1}
                step="any"
                aria-label={prop + " " + stop}
                value={prop === "size" ? p[`size${stop}`] : p[`alpha${stop}`]}
                onchange={(e) =>
                  numeric(
                    prop === "size" ? `size${stop}` : `alpha${stop}`,
                    e.currentTarget,
                  )}
              />{/each}{/each}
        </div>
        <div
          class="gradient"
          style:background={`linear-gradient(90deg,${p.colorStart},${p.colorMid},${p.colorEnd})`}
        ></div>
      </div>
    </div>
  {:else}
    <div class="empty">
      {#if owner}<button onclick={() => editor.addEmitter(false)}>
          Add Particle Emitter to {owner.name}
        </button>{/if}
      <button onclick={() => editor.addEmitter(true)}>
        New Particle Emitter
      </button>
    </div>
  {/if}
</section>

<style>
  section {
    flex: 1;
    min-height: 0;
    display: block;
    overflow: auto;
    font-size: 12px;
    padding: 0 14px 6px;
  }
  .controls,
  .empty {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 7px 0;
    min-width: max-content;
  }
  .empty {
    justify-content: center;
    height: 100%;
  }
  strong,
  h4 {
    color: var(--mint);
  }
  strong {
    font-size: 14px;
    margin-right: 5px;
    max-width: 170px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .scrub {
    accent-color: var(--mint);
    flex: 1;
    min-width: 90px;
  }
  button {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 5px 9px;
    background: #303640;
    border-radius: 5px;
  }
  .columns {
    display: grid;
    grid-template-columns:
      minmax(125px, 1fr) repeat(2, minmax(174px, 1fr))
      minmax(244px, 1.5fr);
    gap: 16px;
  }
  h4 {
    min-height: 24px;
    margin: 0 0 4px;
    font-weight: 500;
  }
  label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 3px 0;
  }
  select,
  input[type="number"],
  input[type="color"] {
    border-radius: 4px;
    background: #10141c;
    border: 1px solid var(--line);
    height: 25px;
    color: inherit;
    min-width: 0;
  }
  .controls select {
    flex: none;
    width: 138px;
  }
  label input[type="checkbox"] {
    flex: none;
    width: 16px;
  }
  select {
    padding: 2px 5px;
  }
  label input[type="number"] {
    flex: none;
  }
  input[type="number"] {
    padding: 3px;
    width: 74px;
    padding-left: 6px;
  }
  .columns select {
    width: 100%;
    margin-bottom: 6px;
  }
  .curve {
    display: grid;
    grid-template-columns: 42px repeat(3, 1fr);
    gap: 6px;
    align-items: center;
  }
  .curve input {
    width: 100%;
  }
  .gradient {
    height: 5px;
    margin: 8px 0 0 48px;
    border-radius: 4px;
  }
  p {
    color: #ffa67c;
  }
</style>
