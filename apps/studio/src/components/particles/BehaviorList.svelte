<script lang="ts">
  import {
    behaviorCatalog,
    behaviorTypes,
    behaviorFields,
    makeBehavior,
    type Behavior,
    type BehaviorType,
    type BehaviorValue,
    type Stop,
  } from "@orbit/core";
  import { Trash2, Plus, X } from "lucide-svelte";
  let {
    list,
    change,
    children,
  }: {
    children: import("svelte").Snippet;
    list: Behavior[];
    change: (next: Behavior[]) => void;
  } = $props();
  const groups = [
    ...new Set(behaviorTypes.map((t) => behaviorCatalog[t].group)),
  ];
  const spawn = $derived(
    list.find((b) => behaviorCatalog[b.type].group === "Spawn"),
  );
  function chooseSpawn(shape: string) {
    const rest = list.filter((b) => b !== spawn);
    if (shape === "Point") return change(rest);
    const next =
      shape === "Torus"
        ? makeBehavior("spawnTorus")
        : shape === "Radial burst"
          ? makeBehavior("spawnBurst")
          : makeBehavior("spawnShape", {
              ...(spawn?.type === "spawnShape" ? spawn.config : {}),
              shape,
            });
    change([next, ...rest]);
  }
  function update(b: Behavior, next?: Behavior) {
    change(list.flatMap((x) => (x !== b ? [x] : next ? [next] : [])));
  }
  function set(b: Behavior, key: string, value: BehaviorValue) {
    update(b, { ...b, config: { ...b.config, [key]: value } });
  }
  function addKey(keys: Stop[]) {
    let i = 1;
    for (let j = 2; j < keys.length; j++)
      if (keys[j].time - keys[j - 1].time > keys[i].time - keys[i - 1].time)
        i = j;
    const a = keys[i - 1],
      b = keys[i];
    const value =
      typeof a.value === "number" ? (a.value + Number(b.value)) / 2 : a.value;
    return [
      ...keys.slice(0, i),
      { time: (a.time + b.time) / 2, value },
      ...keys.slice(i),
    ];
  }
  function add(el: HTMLSelectElement) {
    const t = el.value as BehaviorType;
    el.value = "";
    if (t) change([makeBehavior(t), ...list]);
  }
</script>

<div class="heading">
  <b>Behaviors · {list.length}</b>
  <select aria-label="Add behavior" onchange={(e) => add(e.currentTarget)}>
    <option value="">+ Add behavior</option>
    {#each groups as group}<optgroup label={group}>
        {#each behaviorTypes.filter((t) => behaviorCatalog[t].group === group) as type}
          <option
            value={type}
            disabled={list.some((b) => behaviorCatalog[b.type].group === group)}
          >
            {behaviorCatalog[type].label}
          </option>
        {/each}
      </optgroup>{/each}
  </select>
</div>
<label>
  Spawn shape
  <select
    aria-label="Spawn shape"
    value={!spawn
      ? "Point"
      : spawn.type === "spawnShape"
        ? spawn.config.shape
        : behaviorCatalog[spawn.type].label}
    onchange={(e) => chooseSpawn(e.currentTarget.value)}
  >
    {#each ["Point", ...behaviorFields("spawnShape").shape.options!, "Torus", "Radial burst"] as name}
      <option>{name}</option>
    {/each}
  </select>
</label>
{#if spawn}{@render card(spawn)}{/if}
{@render children()}
{#each list.filter((b) => b !== spawn) as b (b.type)}
  {@render card(b)}
{:else}<small>
    Add a behavior to control movement, color, size or rotation.
  </small>{/each}
{#snippet card(b: Behavior)}
  <article>
    <div class="row">
      <input
        type="checkbox"
        aria-label={"Enable " + behaviorCatalog[b.type].label}
        checked={b.enabled}
        onchange={() => update(b, { ...b, enabled: !b.enabled })}
      />
      {#if b === spawn}<strong>Spawn settings</strong>{:else}<select
          aria-label={behaviorCatalog[b.type].group + " behavior"}
          value={b.type}
          onchange={(e) =>
            update(b, makeBehavior(e.currentTarget.value as BehaviorType))}
        >
          {#each behaviorTypes.filter((t) => behaviorCatalog[t].group === behaviorCatalog[b.type].group) as t}<option
              value={t}
            >
              {behaviorCatalog[t].label}
            </option>{/each}
        </select>{/if}
      <button
        title={"Remove " + behaviorCatalog[b.type].label}
        onclick={() => update(b)}
      >
        <Trash2 />
      </button>
    </div>
    {#if b.enabled}
      {#each Object.entries(behaviorFields(b.type)).filter(([key]) => key !== "shape") as [key, spec]}
        {#each [b.config[key]] as val}
          {#if Array.isArray(val)}
            {#if b.type === "color"}<div
                class="gradient"
                style:background={"linear-gradient(90deg," +
                  val.map((k) => k.value + " " + k.time * 100 + "%").join(",") +
                  ")"}
              ></div>{/if}
            {#if b.type !== "rngcolor"}<div class="row">
                <small>Lifetime (0–1)</small><small>{spec.label}</small>
              </div>{/if}
            {#each val as k, i}
              <div class="row">
                {#if b.type !== "rngcolor"}<input
                    type="number"
                    aria-label={spec.label + " time " + (i + 1)}
                    step="any"
                    min="0"
                    max="1"
                    disabled={!i || i === val.length - 1}
                    value={k.time}
                    onchange={(e) => {
                      const t = e.currentTarget.valueAsNumber;
                      if (!i || !(t > val[i - 1].time && t < val[i + 1].time)) {
                        e.currentTarget.value = String(k.time);
                        return;
                      }
                      set(
                        b,
                        key,
                        val.map((x) => (x === k ? { ...k, time: t } : x)),
                      );
                    }}
                  />{/if}
                {#if typeof k.value === "string"}<input
                    type="color"
                    aria-label={spec.label + " value " + (i + 1)}
                    value={k.value}
                    onchange={(e) =>
                      set(
                        b,
                        key,
                        val.map((x) =>
                          x === k ? { ...k, value: e.currentTarget.value } : x,
                        ),
                      )}
                  />
                {:else}<input
                    type="number"
                    aria-label={spec.label + " value " + (i + 1)}
                    min={spec.min}
                    max={spec.max}
                    step="any"
                    value={k.value}
                    onchange={(e) => {
                      const el = e.currentTarget;
                      if (!el.value || !el.validity.valid)
                        el.value = String(k.value);
                      else
                        set(
                          b,
                          key,
                          val.map((x) =>
                            x === k ? { ...k, value: el.valueAsNumber } : x,
                          ),
                        );
                    }}
                  />{/if}
                <button
                  title={"Delete " + spec.label + " point " + (i + 1)}
                  disabled={val.length <= 2 ||
                    (b.type !== "rngcolor" && (!i || i === val.length - 1))}
                  onclick={() => {
                    const left = val.filter((x) => x !== k);
                    set(
                      b,
                      key,
                      b.type === "rngcolor"
                        ? left.map((x, j) => ({
                            ...x,
                            time: j / (left.length - 1),
                          }))
                        : left,
                    );
                  }}
                >
                  <X />
                </button>
              </div>
            {/each}
            <button
              disabled={val.length >= 32}
              onclick={() => set(b, key, addKey(val))}
            >
              <Plus />{b.type === "rngcolor" ? "Add color" : "Add point"}
            </button>
          {:else if spec.options}
            <label>
              {spec.label}<select
                value={val}
                onchange={(e) => set(b, key, e.currentTarget.value)}
              >
                {#each spec.options as name}<option>{name}</option>{/each}
              </select>
            </label>
          {:else if typeof val === "string"}<label>
              {spec.label}<input
                type="color"
                value={val}
                onchange={(e) => set(b, key, e.currentTarget.value)}
              />
            </label>
          {:else}
            <label>
              {spec.label}<input
                type="number"
                step="any"
                min={spec.min}
                max={spec.max}
                value={val}
                onchange={(e) => {
                  const el = e.currentTarget;
                  if (!el.value || !el.validity.valid) {
                    el.value = String(val);
                    return;
                  }
                  const v = el.valueAsNumber;
                  const config = { ...b.config, [key]: v };
                  if (
                    key.startsWith("min") &&
                    Number(config["max" + key.slice(3)]) < v
                  )
                    config["max" + key.slice(3)] = v;
                  if (
                    key.startsWith("max") &&
                    Number(config["min" + key.slice(3)]) > v
                  )
                    config["min" + key.slice(3)] = v;
                  update(b, { ...b, config });
                }}
              />
            </label>
          {/if}
        {/each}
      {/each}
    {/if}
  </article>
{/snippet}

<style>
  .heading,
  .row {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 5px 0;
  }
  strong {
    flex: 1;
  }
  .heading {
    margin: 14px 0 8px;
    color: var(--mint);
  }
  .heading select {
    max-width: 155px;
    margin-left: auto;
  }
  article {
    background: #151922;
    border: 1px solid var(--line);
    border-radius: 7px;
    padding: 5px 9px;
    margin-bottom: 9px;
  }
  input[type="checkbox"] {
    flex: none;
    width: 16px;
  }
  input,
  select {
    height: 26px;
    padding: 3px 5px;
    min-width: 0;
  }
  input[type="color"] {
    padding: 1px;
  }
  label {
    justify-content: space-between;
    text-transform: none;
    margin: 5px 0;
  }
  label input,
  label select {
    max-width: 50%;
  }
  button {
    padding: 4px 6px;
    gap: 3px;
    font-size: 12px;
    color: var(--mint);
  }
  button:disabled {
    opacity: 0.25;
  }
  button :global(svg) {
    width: 14px;
    height: 14px;
  }
  small {
    flex: 1;
    color: var(--dim);
  }
  .gradient {
    height: 9px;
    margin: 10px 0;
    border-radius: 3px;
  }
</style>
