<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import { newMotion } from "@orbit/core";
  import { template, generate, activePreset } from "../../tools/PathPresets";
  const editor = useEditor();
  const icons = {
    Pen: "M3 15 L9 3 L21 15 M3 15 Q16 16 21 3",
    Arc: "M2 15 Q12 -9 22 15",
    Swirl:
      "M1 13 C12 13 12 3 7 3 C1 3 7 16 16 13 C23 10 19 1 16 4 Q12 10 23 13",
    Zigzag: "M1 14 L6 4 L12 14 L18 4 L23 14",
    Wave: "M1 9 Q6 -4 12 9 T23 9",
    Spiral:
      "M12 9 c-2 -3 -6 2 -1 4 c8 3 11 -9 2 -11 C2 -1 -2 16 12 17 Q21 18 23 9",
    Sweep: "M1 15 C10 15 6 3 12 3 S14 15 23 15",
  };
  const current = $derived(
    (editor.obj?.motion && activePreset(editor.obj.motion)?.name) || "Pen",
  );
  function choose(name: string) {
    const m = editor.obj?.motion ?? newMotion();
    if (name === current) return;
    const preset = name === "Pen" ? undefined : template(name);
    editor.edit({
      motion: {
        ...m,
        preset,
        points: preset ? generate(preset) : m.points,
        closed: preset ? false : m.closed,
      },
    });
  }
</script>

<div
  role="toolbar"
  tabindex="-1"
  aria-label="Path tools"
  onpointerdown={(e) => e.stopPropagation()}
  ondblclick={(e) => e.stopPropagation()}
>
  {#each Object.entries(icons) as [name, d]}
    <button
      aria-pressed={current === name}
      title={name === "Pen"
        ? "Edit points freely"
        : "Replace path with " + name}
      onclick={() => choose(name)}
    >
      <svg aria-hidden="true" viewBox="0 0 24 18"><path {d} /></svg>{name}
    </button>
  {/each}
  <button class="done" onclick={() => editor.setTool("v")}>Done</button>
</div>

<style>
  div {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 6;
    display: flex;
    gap: 3px;
    max-width: calc(100% - 16px);
    overflow-x: auto;
    padding: 5px;
    border: 1px solid #414955;
    border-radius: 10px;
    background: #191e27;
    box-shadow: 0 4px 14px #0005;
  }
  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-width: 48px;
    height: 46px;
    border-radius: 6px;
    font-size: 11px;
    color: #c8d1df;
  }
  button:hover {
    background: #303946;
  }
  button[aria-pressed="true"] {
    color: #65e6c1;
    background: #204540;
  }
  svg {
    width: 24px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .done {
    color: #65e6c1;
    font-size: 12px;
  }
</style>
