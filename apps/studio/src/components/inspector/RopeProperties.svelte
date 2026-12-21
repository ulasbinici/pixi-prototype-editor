<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import KeyButton from "./KeyButton.svelte";
  import { names } from "$editor/keyframes";
  import { ropeModes, type Rope } from "@orbit/core";
  const editor = useEditor();
  const item = $derived(editor.obj!);
  const rope = $derived(item.rope!);
  const fields = [
    "segments",
    "length",
    "width",
    "taper",
    "textureScale",
  ] as const;
  const labels = {
    length: "Length (px)",
    segments: "Segments",
    width: "Thickness",
    taper: "Taper",
    textureScale: "Texture scale",
  };
  function change(patch: Partial<Rope>) {
    editor.edit({ rope: { ...rope, ...patch } });
  }
  function link(id: string) {
    const source = editor.s.items.find((n) => n.id === id);
    const previous = editor.s.items.find((n) => n.id === rope.source);
    editor.setTool("v");
    editor.edit({
      rope: { ...rope, source: source?.id },
      ...(source
        ? { x: source.x, y: source.y, motion: structuredClone(source.motion) }
        : previous?.motion
          ? { motion: structuredClone(previous.motion) }
          : {}),
    });
  }
</script>

<label>
  Texture<select
    value={item.asset}
    onchange={(e) => editor.edit({ asset: e.currentTarget.value })}
  >
    <option value="">Solid color</option>
    {#each editor.s.assets.filter((a) => !a.spine && !a.frames) as a}<option
        value={a.id}
      >
        {a.name}
      </option>{/each}
  </select>
</label>
<label>
  Path source<select
    value={rope.source ?? ""}
    onchange={(e) => link(e.currentTarget.value)}
  >
    <option value="">Own path</option>
    {#if rope.source && !editor.s.items.some((n) => n.id === rope.source && n.motion && n.parent === item.parent)}<option
        value={rope.source}
      >
        Missing source
      </option>{/if}
    {#each editor.s.items.filter((n) => n.motion && !n.rope && n.parent === item.parent) as n}<option
        value={n.id}
      >
        {n.name}
      </option>{/each}
  </select>
</label>
<label>
  Mode<select
    value={rope.mode}
    onchange={(e) => change({ mode: e.currentTarget.value as Rope["mode"] })}
  >
    {#each ropeModes as mode}<option>{mode}</option>{/each}
  </select>
</label>
{#each editor.fields.slice(5) as k}
  <div class="propfield detail">
    <KeyButton field={k} /><label>
      {names[k]}<input
        type="number"
        min="0"
        max="1"
        step=".01"
        value={editor.value(k)}
        onchange={(e) => editor.property(k, e.currentTarget.valueAsNumber)}
      />
    </label>
  </div>
{/each}
<small>Progress 0 follows path timing. Key Progress for manual playback.</small>
{#each fields.filter((k) => k !== "length" || rope.mode === "Trail" || rope.mode === "Follow Path") as key}<label>
    {labels[key]}<input
      type="number"
      min={key === "segments" ? 2 : key === "width" || key === "length" ? 1 : 0}
      max={key === "segments" ? 512 : key === "taper" ? 1 : undefined}
      step={key === "taper" || key === "textureScale" ? 0.05 : 1}
      value={rope[key]}
      onchange={(e) => {
        if (e.currentTarget.validity.valid && e.currentTarget.value)
          change({ [key]: e.currentTarget.valueAsNumber });
        else e.currentTarget.value = String(rope[key]);
      }}
    />
  </label>{/each}
