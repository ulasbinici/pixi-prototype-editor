<script lang="ts">
  import { onMount, tick } from "svelte";
  import Modal from "../ui/Modal.svelte";
  import type { Command } from "$editor/Commands";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const {
    menus,
    close,
  }: { menus: Record<string, Command[]>; close: () => void } = $props();
  type Layout = {
    name: string;
    tab: string;
    sizes: Partial<Record<string, number>>;
  };
  type Mode = "Command Palette" | "Keyboard Shortcuts" | "Saved Layouts";
  let mode = $state<Mode>(),
    query = $state(""),
    index = $state(0),
    message = $state("");
  const storage = "orbit.studio.tools.v1";
  let layouts = $state<Layout[]>([]),
    bindings = $state<Record<string, string>>({});
  const all = $derived(
    Object.entries(menus).flatMap(([group, items]) =>
      items.map((item) => ({ ...item, group, id: group + "/" + item.label })),
    ),
  );
  const matches = $derived(
    all.filter(
      (item) =>
        (item.group + " " + item.label)
          .toLowerCase()
          .includes(query.toLowerCase().trim()) &&
        (mode !== "Command Palette" || !item.disabled),
    ),
  );
  function save() {
    try {
      localStorage.setItem(storage, JSON.stringify({ layouts, bindings }));
      message = "";
    } catch {
      message = "Storage unavailable. Changes last for this session.";
    }
  }
  function show(next: Mode) {
    close();
    mode = next;
    index = 0;
    query = message = "";
  }
  function dismiss() {
    mode = undefined;
  }
  function execute(item: Command) {
    if (!item || item.disabled || editor.saving) return;
    dismiss();
    close();
    item.run();
  }
  function chord(e: KeyboardEvent) {
    if (
      !e.altKey ||
      !e.shiftKey ||
      e.ctrlKey ||
      e.metaKey ||
      !/^Key[A-Z]$/.test(e.code)
    )
      return "";
    return "Alt Shift " + e.code.slice(-1);
  }
  function assign(e: KeyboardEvent, id: string) {
    if (e.key === "Tab" || e.key === "Escape") return;
    e.preventDefault();
    if (e.key === "Backspace" || e.key === "Delete") {
      delete bindings[id];
      save();
      return;
    }
    const value = chord(e);
    if (!value) return;
    const conflict = all.find(
      (item) => item.id !== id && bindings[item.id] === value,
    );
    if (conflict) {
      message = "Already assigned to " + conflict.label;
      return;
    }
    bindings[id] = value;
    save();
  }
  function shortcut(e: KeyboardEvent) {
    if (
      mode ||
      editor.editingScript ||
      editor.playing ||
      editor.saving ||
      !editor.ready ||
      editor.opening ||
      document.querySelector("dialog[open]") ||
      (e.target instanceof Element &&
        e.target.closest(
          "input,textarea,select,[contenteditable=true],.monaco-editor",
        ))
    )
      return;
    const palette =
      (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyK";
    const value = chord(e);
    const item = value && all.find((i) => bindings[i.id] === value);
    if (!palette && !item) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (palette) show("Command Palette");
    else if (item) execute(item);
  }
  onMount(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storage) ?? "{}");
      if (Array.isArray(data.layouts))
        layouts = data.layouts.filter(
          (l: Layout) =>
            typeof l?.name === "string" &&
            typeof l.sizes === "object" &&
            ["Timeline", "Assets", "Console"].includes(l.tab),
        );
      if (data.bindings && typeof data.bindings === "object")
        bindings = data.bindings;
    } catch {}
    const controller = new AbortController(),
      signal = controller.signal;
    window.addEventListener("orbit-palette", () => show("Command Palette"), {
      signal,
    });
    window.addEventListener(
      "orbit-shortcuts",
      () => show("Keyboard Shortcuts"),
      { signal },
    );
    window.addEventListener("orbit-layouts", () => show("Saved Layouts"), {
      signal,
    });
    window.addEventListener("keydown", shortcut, { signal, capture: true });
    return () => controller.abort();
  });
  function accept() {
    if (mode === "Command Palette") {
      execute(matches[index]);
      return;
    }
    if (mode === "Saved Layouts") {
      const name = query.trim();
      if (!name) return;
      if (layouts.some((l) => l.name === name)) {
        message = "Choose another layout name.";
        return;
      }
      layouts.push({
        name,
        tab: editor.tab,
        sizes: { ...editor.preferences.layout },
      });
      query = "";
      save();
      return;
    }
    dismiss();
  }
  function navigate(e: KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      accept();
      return;
    }
    if (
      mode !== "Command Palette" ||
      !matches.length ||
      !["ArrowDown", "ArrowUp"].includes(e.key)
    )
      return;
    e.preventDefault();
    index =
      (index + (e.key === "ArrowDown" ? 1 : -1) + matches.length) %
      matches.length;
    tick().then(() =>
      document
        .querySelector(".paletteResults .current")
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  function restore(l: Layout) {
    editor.tab = l.tab;
    editor.preferences.layout = { ...l.sizes };
    window.dispatchEvent(new Event("orbit-restore-layout"));
    dismiss();
  }
</script>

{#if mode}
  <Modal
    title={mode}
    action={mode === "Saved Layouts"
      ? "Save layout"
      : mode === "Command Palette"
        ? "Run"
        : "Done"}
    cancel={dismiss}
    {accept}
    disabled={mode === "Saved Layouts"
      ? !query.trim()
      : mode === "Command Palette" && !matches.length}
  >
    <div class="tools">
      <input
        aria-label={mode === "Saved Layouts"
          ? "Layout name"
          : "Search commands"}
        placeholder={mode === "Saved Layouts"
          ? "Name the current panel layout"
          : "Search commands…"}
        maxlength="72"
        bind:value={query}
        oninput={() => (index = 0)}
        onkeydown={navigate}
      />
      {#if mode === "Keyboard Shortcuts"}<small>
          Focus a shortcut and press Alt + Shift + a letter. Backspace clears
          it. Default keys stay active.
        </small>{/if}
      {#if message}<small role="status">{message}</small>{/if}
      <div class="paletteResults">
        {#if mode === "Saved Layouts"}
          {#each layouts as layout, i}
            <div class="row">
              <button onclick={() => restore(layout)}>
                {layout.name}<small>{layout.tab}</small>
              </button><button
                class="remove"
                aria-label={"Delete layout " + layout.name}
                onclick={() => {
                  layouts.splice(i, 1);
                  save();
                }}
              >
                ×
              </button>
            </div>
          {:else}<small>
              Save panel widths, footer heights and the active tab in this
              browser.
            </small>{/each}
        {:else}
          {#each matches as item, i (item.id)}
            {#if mode === "Keyboard Shortcuts"}
              <label>
                {item.label}<input
                  aria-label={"Shortcut for " + item.label}
                  readonly
                  placeholder={item.shortcut ?? "Unassigned"}
                  value={bindings[item.id] ?? ""}
                  onkeydown={(e) => assign(e, item.id)}
                />
              </label>
            {:else}
              <button
                class={{ current: index === i }}
                onclick={() => execute(item)}
              >
                <small>{item.group}</small>{item.label}<kbd>
                  {bindings[item.id] ?? item.shortcut ?? ""}
                </kbd>
              </button>
            {/if}
          {:else}<small>No matching commands</small>{/each}
        {/if}
      </div>
    </div>
  </Modal>
{/if}

<style>
  .tools,
  .paletteResults {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  .tools > input {
    width: 100%;
    padding: 9px;
  }
  .paletteResults {
    overflow: auto;
    max-height: min(42vh, 360px);
    gap: 3px;
  }
  small,
  kbd {
    color: #abb8cc;
    font: 12px system-ui;
  }
  button,
  label,
  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  button,
  label {
    padding: 7px;
    text-align: left;
    justify-content: flex-start;
    width: 100%;
    border-radius: 5px;
    overflow-wrap: anywhere;
  }
  button small {
    min-width: 56px;
  }
  button:hover,
  button.current {
    background: #204e4b;
    color: #82ffdf;
  }
  button.remove {
    width: 30px;
  }
  kbd,
  label input,
  .row small {
    margin-left: auto;
  }
  label input {
    width: 120px;
    flex: none;
    text-align: center;
  }
</style>
