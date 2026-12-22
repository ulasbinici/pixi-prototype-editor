<script lang="ts">
  import WorkspaceTools from "./WorkspaceTools.svelte";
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
  let context = $state<{ x: number; y: number }>();
  function popup(e: MouseEvent) {
    if (
      !(e.target instanceof Element) ||
      !e.target.closest(".viewport") ||
      editor.preview ||
      editor.editingScript ||
      !editor.ready ||
      e.target.closest("input,textarea,button,.monaco-editor")
    )
      return;
    e.preventDefault();
    close();
    editor.contextPick(e);
    context = {
      x: Math.max(0, Math.min(e.clientX, window.innerWidth - 210)),
      y: Math.max(0, Math.min(e.clientY, window.innerHeight - 330)),
    };
  }
  let bar: HTMLDivElement;
  let expanded = $state("");
  function register(el: HTMLDetailsElement, title: string) {
    if (title === "File") editor.fileMenu = el;
  }
  function close() {
    context = undefined;
    bar.querySelectorAll("details").forEach((d) => (d.open = false));
  }
  function hover(el: HTMLDetailsElement) {
    if (bar.querySelector("details[open]")) el.open = true;
  }
  function key(e: KeyboardEvent) {
    if (context && e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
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
  oncontextmenu={popup}
  onpointerdown={(e) => {
    if (
      !bar.contains(e.target as Node) &&
      !(e.target as Element).closest(".sceneMenu")
    )
      close();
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
{#if context}
  <div
    class="sceneMenu"
    role="group"
    aria-label="Scene actions"
    style:left={context.x + "px"}
    style:top={context.y + "px"}
  >
    {#each [...menus.Edit, ...menus.View].filter( (item) => ["Copy", "Paste", "Duplicate", "Delete", "Group", "Ungroup", "Frame Selected", "Frame All"].includes(item.label) ) as item}
      <button
        disabled={item.disabled || editor.saving}
        onclick={() => {
          close();
          item.run();
        }}
      >
        {item.label}<kbd>{item.shortcut ?? ""}</kbd>
      </button>
    {/each}
  </div>
{/if}
<WorkspaceTools {menus} {close} />
{#if building}<BuildSettings close={() => (building = false)} />{/if}
{#if settings}<GridSettings close={() => (settings = false)} />{/if}

<style>
  .sceneMenu {
    position: fixed;
    z-index: 1000;
    display: grid;
    gap: 2px;
    background: #23262f;
    border: 1px solid #414956;
    border-radius: 8px;
    padding: 5px;
    box-shadow: 0 8px 28px #0006;
    width: 205px;
    max-height: 90vh;
    overflow: auto;
  }
  .sceneMenu button {
    display: flex;
    align-items: center;
    padding: 8px;
  }
  .sceneMenu button:hover:not(:disabled) {
    background: #28514e;
  }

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
