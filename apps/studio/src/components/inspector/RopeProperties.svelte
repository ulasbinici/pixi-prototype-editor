<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import { type Rope } from "@orbit/core";
  const editor = useEditor();
  const item = $derived(editor.obj!);
  const rope = $derived(item.rope!);
  const fields = ["segments", "width", "taper", "textureScale"] as const;
  const labels = {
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
    editor.setTool("v");
    editor.edit({
      rope: { ...rope, source: source?.id },
      ...(source
        ? { x: source.x, y: source.y, motion: structuredClone(source.motion) }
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
    {#each editor.s.items.filter((n) => n.motion && !n.rope && n.parent === item.parent) as n}<option
        value={n.id}
      >
        {n.name}
      </option>{/each}
  </select>
</label>
{#each fields as key}<label>
    {labels[key]}<input
      type="number"
      min={key === "segments" ? 2 : key === "width" ? 1 : 0}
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
