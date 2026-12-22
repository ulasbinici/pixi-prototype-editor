<script lang="ts">
  import type { Snippet } from "svelte";
  import PanelDivider from "./PanelDivider.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { onMount } from "svelte";
  onMount(() => {
    function reset() {
      sizes = {};
      set("left");
    }
    function restore() {
      sizes = { ...editor.preferences.layout };
      set("left", sizes.left);
    }
    window.addEventListener("orbit-restore-layout", restore);
    window.addEventListener("orbit-reset-layout", reset);
    return () => {
      window.removeEventListener("orbit-reset-layout", reset);
      window.removeEventListener("orbit-restore-layout", restore);
    };
  });
  const editor = useEditor();
  let { children }: { children: Snippet } = $props();
  const key = "orbit.studio.layout.v1";
  type Sizes = Partial<Record<string, number>>;
  function load(): Sizes {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? "{}");
      return data && typeof data === "object" ? data : {};
    } catch {
      return {};
    }
  }
  let sizes = $state(load());
  $effect(() => {
    editor.preferences.layout = { ...sizes };
  });
  let width = $state(1280),
    height = $state(641);
  function set(id: string, value?: number) {
    if (value === undefined) delete sizes[id];
    else sizes[id] = value;
    try {
      localStorage.setItem(key, JSON.stringify(sizes));
    } catch {
      /* Session-only sizing when storage is unavailable. */
    }
  }
  function clamp(min: number, value: number, max: number) {
    return Math.round(Math.max(min, Math.min(value, max)));
  }
  function size(id: string, fallback: number) {
    return Number.isFinite(sizes[id]) ? sizes[id]! : fallback;
  }
  const sideSpace = $derived(Math.max(412, width - 405));
  const right = $derived(
    clamp(
      232,
      size("right", clamp(237, width * 0.2, 305)),
      Math.min(580, sideSpace - 180),
    ),
  );
  const left = $derived(
    clamp(
      180,
      size("left", clamp(180, width * 0.16, 250)),
      Math.min(520, sideSpace - right),
    ),
  );
  const bottom = $derived(
    clamp(
      90,
      size(
        editor.tab,
        editor.tab === "Timeline"
          ? 270
          : editor.tab === "Scripts"
            ? 160
            : clamp(160, (height + 79) * 0.22, 245),
      ),
      height - 208,
    ),
  );
</script>

<main
  inert={editor.opening || !editor.ready}
  bind:clientWidth={width}
  bind:clientHeight={height}
  style:grid-template-columns={"48px " +
    left +
    "px minmax(0,1fr) " +
    right +
    "px"}
  style:grid-template-rows={"minmax(0,1fr) " + bottom + "px"}
>
  {@render children()}
  <PanelDivider
    edge="left"
    label="Hierarchy"
    value={left}
    min={180}
    max={Math.min(520, sideSpace - right)}
    resize={(v) => set("left", v)}
    reset={() => set("left")}
  />
  <PanelDivider
    edge="right"
    label="Inspector"
    value={right}
    min={232}
    max={Math.min(580, sideSpace - left)}
    resize={(v) => set("right", v)}
    reset={() => set("right")}
  />
  <PanelDivider
    edge="bottom"
    label="bottom panel"
    value={bottom}
    min={90}
    max={height - 208}
    resize={(v) => set(editor.tab, v)}
    reset={() => set(editor.tab)}
  />
</main>
