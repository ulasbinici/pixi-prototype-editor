<script lang="ts">
  import ComponentField from "./ComponentField.svelte";
  import type { ConfigValue } from "@orbit/core";
  import { referenceId, resolveValue, type FieldSpec } from "@orbit/sdk";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let {
    spec,
    value,
    change,
    label,
  }: {
    spec: FieldSpec;
    value?: ConfigValue;
    change: (value: ConfigValue) => void;
    label?: string;
  } = $props();
  const title = $derived(label ?? spec.name);
  const current = $derived(resolveValue(spec, value));
  const group = $derived(current as Record<string, ConfigValue>);
  const list = $derived(current as ConfigValue[]);
  const choices = $derived.by(() => {
    if (spec.kind === "AudioClip")
      return (editor.s.sounds ?? []).flatMap((a) =>
        a.regions.map((r) => ({
          id: a.id + "/" + r.name,
          name: a.name + " · " + r.name,
        })),
      );
    if (spec.kind === "Asset") return editor.s.assets;
    if (spec.target === "text")
      return editor.s.items.filter((item) => typeof item.text === "string");
    if (spec.kind === "SceneObject") return editor.s.items;
    if (spec.kind === "Spine")
      return editor.s.items.filter((i) =>
        editor.s.assets.some((a) => a.id === i.asset && a.spine),
      );
  });
  function reference(id: string) {
    invalid = false;
    change(resolveValue(spec, id));
  }
  function drop(e: DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    const dt = e.dataTransfer;
    if (!dt) return;
    const id =
      spec.kind === "AudioClip"
        ? dt.getData("orbit-sound") + "/" + dt.getData("orbit-region")
        : dt.getData(
            spec.kind === "Asset" ? "asset" : "application/x-orbit-item",
          );
    if (choices?.some((x) => x.id === id)) reference(id);
    else invalid = true;
  }
  let invalid = $state(false);
</script>

{#if spec.kind === "Group"}
  <details open>
    <summary>{title}</summary>
    {#each spec.fields ?? [] as child}
      <ComponentField
        spec={child}
        value={group[child.name]}
        change={(v) => change({ ...group, [child.name]: v })}
      />
    {/each}
  </details>
{:else if spec.kind === "Array" && spec.element}
  <details open>
    <summary>{title} · {list.length}</summary>
    {#each list as item, i}
      <div class="entry">
        <ComponentField
          spec={spec.element}
          label={title + " " + (i + 1)}
          value={item}
          change={(v) => change(list.map((x, j) => (i === j ? v : x)))}
        />
        <button
          title={"Remove " + title + " " + (i + 1)}
          onclick={() => change(list.filter((_, j) => j !== i))}
        >
          −
        </button>
      </div>
    {/each}
    <button
      disabled={list.length >= 1024}
      onclick={() => change([...list, structuredClone(spec.element!.value)])}
    >
      + Add {title}
    </button>
  </details>
{:else}
  <label>
    {title}
    {#if choices}
      <select
        value={referenceId(current)}
        ondragover={(e) => e.preventDefault()}
        ondrop={drop}
        onchange={(e) => {
          reference(e.currentTarget.value);
        }}
      >
        <option value="">None</option>
        {#if referenceId(current) && !choices.some((c) => c.id === referenceId(current))}<option
            value={referenceId(current)}
          >
            Missing reference
          </option>{/if}
        {#each choices as c}<option value={c.id}>{c.name}</option>{/each}
      </select>
    {:else if spec.kind === "Boolean"}
      <input
        type="checkbox"
        checked={!!current}
        onchange={(e) => change(e.currentTarget.checked)}
      />
    {:else if spec.kind === "Number"}
      <input
        type="number"
        min={spec.min}
        max={spec.max}
        step={spec.step ?? "any"}
        value={Number(current)}
        onchange={(e) => {
          const input = e.currentTarget;
          const next = Number.isFinite(input.valueAsNumber)
            ? resolveValue(spec, input.valueAsNumber)
            : current;
          input.value = String(next);
          if (next !== current) change(next);
        }}
      />
    {:else}
      <input
        type="text"
        placeholder={spec.kind === "Event" ? "Signal name" : ""}
        value={String(current)}
        onchange={(e) => change(e.currentTarget.value)}
      />
    {/if}
  </label>
  {#if invalid}<small>Drop a matching {spec.target ?? spec.kind} reference.</small>{/if}
{/if}

<style>
  details {
    border-left: 1px solid var(--line);
    padding-left: 8px;
    margin: 6px 0;
  }
  summary {
    cursor: pointer;
    color: var(--mint);
    padding: 4px 0;
  }
  .entry {
    display: flex;
    align-items: center;
    gap: 3px;
  }
  .entry > :global(:first-child) {
    flex: 1;
    min-width: 0;
  }
  label {
    overflow-wrap: anywhere;
  }
  label select,
  label input {
    min-width: 0;
  }
  small {
    color: #ffd778;
  }
</style>
