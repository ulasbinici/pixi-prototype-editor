<script lang="ts">
  import { Trash2 } from "lucide-svelte";
  import { FileCode2 } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.obj}
  <h4><FileCode2 /> Components</h4>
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
          disabled={!Object.hasOwn(editor.sources, component.script)}
          onclick={() => editor.showScript(component.script)}
        >
          {component.script}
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
      {#each editor.schemas[component.script] ?? [] as spec}
        <label>
          {spec.name}
          {#if spec.kind === "Spine" || spec.kind === "AudioClip"}
            <select
              value={component.values[spec.name] ?? ""}
              ondragover={(e) => e.preventDefault()}
              ondrop={(e) => editor.bindReference(e, index, spec)}
              onchange={(e) =>
                editor.componentChange(
                  index,
                  (b) => (b.values[spec.name] = e.currentTarget.value),
                )}
            >
              <option value="">None</option>
              {#if spec.kind === "Spine"}
                {#each editor.s.items.filter( (i) => editor.s.assets.some((a) => a.id === i.asset && a.spine) ) as target}
                  <option value={target.id}>{target.name}</option>
                {/each}
              {:else}
                {#each editor.s.sounds ?? [] as sound}
                  {#each sound.regions as region}
                    <option value={sound.id + "/" + region.name}>
                      {sound.name} · {region.name}
                    </option>
                  {/each}
                {/each}
              {/if}
            </select>
          {:else if spec.kind === "Boolean"}
            <input
              type="checkbox"
              checked={!!(component.values[spec.name] ?? spec.value)}
              onchange={(e) =>
                editor.componentChange(
                  index,
                  (b) => (b.values[spec.name] = e.currentTarget.checked),
                )}
            />
          {:else}
            <input
              type={spec.kind === "Number" ? "number" : "text"}
              step="any"
              value={component.values[spec.name] ?? spec.value}
              onchange={(e) =>
                editor.componentChange(
                  index,
                  (b) =>
                    (b.values[spec.name] =
                      spec.kind === "Number"
                        ? e.currentTarget.valueAsNumber
                        : e.currentTarget.value),
                )}
            />
          {/if}
        </label>
      {/each}
    </div>
  {/each}
  <select
    aria-label="Add Component"
    onchange={(e) => {
      const script = e.currentTarget.value;
      e.currentTarget.value = "";
      if (script === "new") editor.tab = "Scripts";
      else if (script)
        editor.edit({
          components: [
            ...(editor.obj!.components ?? []),
            { script, enabled: true, values: {} },
          ],
        });
    }}
  >
    <option value="">+ Add Component</option>
    {#each Object.keys(editor.sources) as file}<option value={file}>
        {file}
      </option>{/each}
    <option value="new">New script…</option>
  </select>
{/if}
