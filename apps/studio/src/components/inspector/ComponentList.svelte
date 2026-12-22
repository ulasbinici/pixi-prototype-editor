<script lang="ts">
  import NativeList from "./NativeList.svelte";
  import { makeNative, nativeRegistry, nativeTypes } from "@orbit/core";
  let query = $state("");
  import { Trash2, FileCode2 } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  import ComponentField from "./ComponentField.svelte";
  const editor = useEditor();

  const entries = $derived(editor.registry.entries());
  const categories = $derived([
    ...new Set(entries.map((e) => e.schema.category)),
  ]);
</script>

{#if editor.obj}<NativeList />
  {#each editor.obj.components ?? [] as component, index}
    <div class="componentBox">
      <div class="componentTitle">
        <input
          type="checkbox"
          aria-label={"Enable " + component.script}
          checked={component.enabled}
          onchange={() =>
            editor.componentChange(index, (b) => (b.enabled = !b.enabled))}
        />
        <button
          title={"Open in editor · " + component.script}
          disabled={!Object.hasOwn(editor.sources, component.script)}
          onclick={() => editor.showScript(component.script)}
        >
          <FileCode2 size={14} />{component.component ?? component.script}
        </button>
        <button
          title={"Remove " + component.script}
          onclick={() =>
            editor.edit({
              components: editor.obj!.components!.filter((_, j) => j !== index),
            })}
        >
          <Trash2 size={14} />
        </button>
      </div>
      {#if !Object.hasOwn(editor.sources, component.script)}<small>
          Missing script
        </small>{/if}
      {#each [editor.registry.resolve(component)] as schema}
        {#if schema}
          {#if !schema.legacy}<small>
              {schema.category} · {component.script}
            </small>{/if}
          <fieldset disabled={!!editor.run || editor.compiling}>
            {#each schema.fields as spec}
              <ComponentField
                {spec}
                value={component.values[spec.name]}
                change={(v) =>
                  editor.componentChange(
                    index,
                    (b) => (b.values[spec.name] = v),
                  )}
              />
            {/each}
          </fieldset>
          {#each schema.actions as action}
            <button
              class="action"
              title="Starts Run mode and invokes this action"
              disabled={!component.enabled || editor.compiling}
              onclick={() => editor.testAction(index, action)}
            >
              ▷ {action}
            </button>
          {/each}
        {:else if editor.schemas[component.script]}<small>
            {editor.schemas[component.script].error ?? "Component unavailable"}
          </small>{/if}
      {/each}
    </div>
  {/each}
  <input type="search" placeholder="Search components" bind:value={query} />
  <select
    aria-label="Add Component"
    onchange={(e) => {
      const [script, name] = e.currentTarget.value.split("#");
      const type = nativeTypes.find((t) => t === script);
      if (type === "orbit.particles") {
        editor.addEmitter(false);
        query = "";
        e.currentTarget.value = "";
        return;
      }
      if (type) {
        editor.edit({
          nativeComponents: [
            ...(editor.obj!.nativeComponents ?? []),
            makeNative(type),
          ],
        });
        query = "";
        e.currentTarget.value = "";
        return;
      }
      const single = editor.schemas[script]?.components[0];
      const component = name ?? (single?.legacy ? undefined : single?.name);
      e.currentTarget.value = "";
      if (script === "new") editor.tab = "Scripts";
      else if (script)
        editor.edit({
          components: [
            ...(editor.obj!.components ?? []),
            {
              script,
              ...(component ? { component } : {}),
              enabled: true,
              values: {},
            },
          ],
        });
    }}
  >
    <option value="">+ Add Component</option>
    {#each nativeTypes.filter((t) => nativeRegistry[t].label
        .toLowerCase()
        .includes(query.toLowerCase())) as type}<optgroup
        label={nativeRegistry[type].category}
      >
        <option
          value={type}
          disabled={(type === "orbit.rigidbody2d" && !!editor.obj.tilemap) ||
            ((type === "orbit.rigidbody2d" || type === "orbit.collider2d") &&
              !!editor.obj.parent) ||
            editor.obj.nativeComponents?.some((c) => c.type === type)}
        >
          {nativeRegistry[type].label}
        </option>
      </optgroup>{/each}
    {#each categories as category}
      <optgroup label={category}>
        {#each entries.filter((e) => e.schema.category === category && e.schema.name
              .toLowerCase()
              .includes(query.toLowerCase())) as entry}
          <option
            value={!entry.plugin
              ? entry.script
              : entry.script + "#" + entry.schema.name}
          >
            {entry.schema.legacy
              ? entry.script
              : (entry.plugin || entry.script) + " / " + entry.schema.name}
          </option>
        {/each}
      </optgroup>
    {/each}
    <option value="new">New script…</option>
  </select>
{/if}

<style>
  .action {
    color: var(--mint);
    background: var(--sel);
    margin: 5px 0;
    width: 100%;
    justify-content: center;
  }
  fieldset {
    min-width: 0;
  }
</style>
