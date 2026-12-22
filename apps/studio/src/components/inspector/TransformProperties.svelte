<script lang="ts">
  import { round } from "$editor/keyframes";
  import { Plus } from "lucide-svelte";
  import { subtree, reparent } from "$editor/scene";
  import { FlipHorizontal2, FlipVertical2 } from "lucide-svelte";
  import KeyButton from "$components/inspector/KeyButton.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { render } = editor.services.renderer;
</script>

{#if editor.obj}
  <div class="propertyRows">
    <label>
      Parent<select
        aria-label="Parent"
        value={editor.obj.parent ?? ""}
        onchange={(e) =>
          editor.update((d) =>
            reparent(
              d,
              d.items.find((i) => i.id === editor.selected)!,
              e.currentTarget.value || undefined,
            ),
          )}
      >
        <option value="">Scene</option>
        {#each editor.s.items.filter((n) => n.group && !subtree( editor.s, [editor.selected] ).includes(n)) as parent}<option
            value={parent.id}
          >
            {parent.name}
          </option>{/each}
      </select>
    </label>
    <label>
      Layer<select
        aria-label="Render layer"
        value={editor.obj.layer ?? ""}
        onchange={(e) => {
          const layer = e.currentTarget.value || undefined;
          editor.update((d) => {
            for (const i of d.items)
              if (editor.selection.includes(i.id)) i.layer = layer;
          });
        }}
      >
        <option value="">Scene</option>
        {#each editor.s.layers ?? [] as l}<option value={l.id}>
            {l.name}
          </option>{/each}
      </select><button
        title="Create render layer"
        onclick={() => {
          editor.layerPanel = true;
          editor.layerAction("", 1);
        }}
      >
        <Plus />
      </button>
    </label>
  </div>
  <div class="align">
    {#each ["Left", "Center", "Right", "Top", "Middle", "Bottom"] as name, j}
      <button
        title={"Align " + name}
        onclick={() => editor.align(j < 3 ? "x" : "y", (j % 3) - 1)}
      >
        {["⇤", "↔", "⇥", "⤒", "↕", "⤓"][j]}
      </button>
    {/each}

    <span class="flipTools">
      {#each [{ axis: "stretchX", factor: editor.obj.stretchX ?? 1 }, { axis: "stretchY", factor: editor.obj.stretchY ?? 1 }] as { axis, factor }}
        <button
          title={axis === "stretchX" ? "Flip horizontal" : "Flip vertical"}
          aria-pressed={factor * editor.value("scale") < 0}
          onclick={() => editor.edit({ [axis]: -factor })}
        >
          {#if axis === "stretchX"}<FlipHorizontal2 />{:else}<FlipVertical2
            />{/if}
        </button>
      {/each}
    </span>
  </div>
  <div class="props">
    {#each editor.props as k, j}
      {#if j < (editor.obj.group ? 4 : 6)}
        <div class="propfield">
          {#if k !== "anchorX" && k !== "anchorY"}<KeyButton field={k} />{/if}
          <label>
            {editor.labels[j]}<input
              type="number"
              step={j < 2 || j === 3 ? 1 : 0.05}
              value={k === "anchorX" || k === "anchorY"
                ? editor.obj[k]
                : editor.value(k)}
              onchange={(e) =>
                editor.property(k, e.currentTarget.valueAsNumber)}
            />
          </label>
        </div>
      {/if}
    {/each}
  </div>
  <div class="props extraTransform">
    {#each ["stretchX", "stretchY"] as axis}
      <label>
        Scale {axis === "stretchX" ? "X" : "Y"}<input
          type="number"
          step=".01"
          value={round(
            (editor.obj[axis as "stretchX"] ?? 1) * editor.value("scale"),
          )}
          onchange={(e) => {
            if (
              editor.obj &&
              editor.value("scale") &&
              Number.isFinite(e.currentTarget.valueAsNumber)
            )
              editor.edit({
                [axis]:
                  editor.signedScale(e.currentTarget.valueAsNumber) /
                  editor.value("scale"),
              });
          }}
        />
      </label>
    {/each}
    {#each ["pivotX", "pivotY"] as axis}
      <label>
        Pivot {axis === "pivotX" ? "X" : "Y"}<input
          type="number"
          step="1"
          value={editor.obj[axis as "pivotX"] ?? 0}
          onchange={(e) => {
            const v = e.currentTarget.valueAsNumber;
            if (editor.obj && Number.isFinite(v))
              editor.setPivot(
                editor.obj,
                axis === "pivotX" ? v : (editor.obj.pivotX ?? 0),
                axis === "pivotY" ? v : (editor.obj.pivotY ?? 0),
              );
          }}
        />
      </label>
    {/each}
  </div>
{/if}
