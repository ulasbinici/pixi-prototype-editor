<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import { commands } from "$editor/Commands";
  import { Check } from "lucide-svelte";
  import BuildSettings from "../dialogs/BuildSettings.svelte";
  import GridSettings from "../dialogs/GridSettings.svelte";
  const editor = useEditor();
  let building = $state(false),
    settings = $state(false);
  const menus = $derived(
    commands(
      editor,
      () => (settings = true),
      () => (building = true),
    ),
  );
  let bar: HTMLDivElement;
  let expanded = $state("");
  function register(el: HTMLDetailsElement, title: string) {
    if (title === "File") editor.fileMenu = el;
  }
  function close() {
    bar.querySelectorAll("details").forEach((d) => (d.open = false));
  }
  function hover(el: HTMLDetailsElement) {
    if (bar.querySelector("details[open]")) el.open = true;
  }
  function key(e: KeyboardEvent) {
    const current = bar.querySelector<HTMLDetailsElement>("details[open]");
    if (!current) return;
    if (e.key === "Escape") {
      current.open = false;
      current.querySelector("summary")?.focus();
      e.preventDefault();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key))
      return;
    e.preventDefault();
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      const nodes = Array.from(bar.querySelectorAll("details"));
      const next =
        nodes[
          (nodes.indexOf(current) +
            (e.key === "ArrowLeft" ? -1 : 1) +
            nodes.length) %
            nodes.length
        ];
      next.open = true;
      next.querySelector("summary")?.focus();
      return;
    }
    const items = Array.from(
      current.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
    );
    const i = items.findIndex((el) => el === document.activeElement);
    items[
      (i + (e.key === "ArrowDown" ? 1 : i < 0 ? 0 : -1) + items.length) %
        items.length
    ]?.focus();
  }
</script>

<svelte:window
  onpointerdown={(e) => {
    if (!bar.contains(e.target as Node)) close();
  }}
  onblur={close}
  onkeydown={key}
/>
<div class="menus" bind:this={bar}>
  {#each Object.entries(menus) as [title, items]}
    <details
      name="main-nav"
      ontoggle={(ev) => {
        if (ev.currentTarget.open) expanded = title;
        else if (expanded === title) expanded = "";
      }}
      class="fileMenu"
      {@attach (el) => register(el, title)}
      onpointerenter={(ev) => hover(ev.currentTarget)}
    >
      <summary>{title}</summary>
      {#if expanded === title}<div>
          {#each items as item}
            {#if item.divider}<hr />{/if}
            <button
              disabled={item.disabled || editor.saving}
              onclick={() => {
                close();
                item.run();
              }}
            >
              <span>
                {#if item.checked}<Check size={13} />{/if}
              </span><span class="label">{item.label}</span>
              {#if item.shortcut}<kbd>{item.shortcut}</kbd>{/if}
            </button>
          {/each}
        </div>{/if}
    </details>
  {/each}
</div>
{#if building}<BuildSettings close={() => (building = false)} />{/if}
{#if settings}<GridSettings close={() => (settings = false)} />{/if}

<style>
  .menus {
    display: flex;
    align-items: center;
    font-size: 13px;
  }
  .fileMenu div {
    min-width: 225px;
    max-height: calc(100vh - 70px);
    overflow: auto;
    background: #23262f;
    border-radius: 9px;
  }
  .fileMenu button {
    padding: 7px;
    gap: 6px;
  }
  .fileMenu button:hover:not(:disabled) {
    background: #28514e;
  }
  span:not(.label) {
    width: 14px;
    color: var(--mint);
    display: flex;
  }
  kbd {
    margin-left: auto;
    color: #98a4b7;
    font: 11px system-ui;
    padding-left: 18px;
  }
  hr {
    height: 1px;
    background: #393e48;
    border: 0;
    margin: 4px;
  }
</style>
