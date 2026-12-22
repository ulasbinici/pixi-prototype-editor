<script lang="ts">
  import { onMount } from "svelte";
  import { catalog, nativeTypes, nativeRegistry } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { X, Package } from "lucide-svelte";
  const editor = useEditor();
  let panel: HTMLDialogElement;
  let search = $state("");
  let busy = $state(false);
  let failure = $state("");
  let filter = $state("All");
  const entries = $derived(
    [
      ...nativeTypes
        .filter((t) => nativeRegistry[t].category !== "Physics")
        .map((type) => ({
          id: null,
          active: true,
          label: nativeRegistry[type].label,
          name: type,
          version: "Built-in",
          description: nativeRegistry[type].category + " component",
          users: editor.workspaces.flatMap(({ doc }) =>
            doc.items
              .filter((i) => i.nativeComponents?.some((c) => c.type === type))
              .map((i) => doc.name + " / " + i.name),
          ),
        })),
      ...[
        {
          name: "pixi.js",
          version: "^8.24.0",
          label: "PixiJS",
          description: "Rendering and scene graph",
        },
        {
          name: "gsap",
          version: "^3.15.1",
          label: "GSAP",
          description: "Timeline and motion paths",
        },
      ].map((a) => ({ ...a, id: null, active: true, users: [] as string[] })),
      ...editor.packageRows.map((row) => ({
        ...row,
        ...catalog[row.id],
        name: catalog[row.id].package,
      })),
    ].filter(
      (a) =>
        (filter === "All" || a.active === (filter === "Enabled")) &&
        (a.name + " " + a.label).toLowerCase().includes(search.toLowerCase()),
    ),
  );
  onMount(() => {
    panel.showModal();
    return () => panel.close();
  });
</script>

<dialog
  bind:this={panel}
  aria-label="Package Manager"
  oncancel={(e) => {
    e.preventDefault();
    if (!busy) editor.packagesOpen = false;
  }}
>
  <div class="heading">
    <Package />Package Manager<button
      aria-label="Close"
      disabled={busy}
      onclick={() => (editor.packagesOpen = false)}
    >
      <X />
    </button>
  </div>
  <div class="filters">
    <input
      type="search"
      placeholder="Search packages and components"
      aria-label="Search packages"
      bind:value={search}
    />
    {#each ["All", "Enabled", "Available"] as f}<button
        aria-pressed={filter === f}
        onclick={() => (filter = f)}
      >
        {f}
      </button>{/each}
  </div>
  {#if failure}<p role="alert">{failure}</p>{/if}
  <div class="rows">
    {#each entries as a}
      <article>
        <div>
          <b>{a.label}</b> <code>{a.version}</code>
          <p>{a.name} · {a.description}</p>
        </div>
        {#if !a.id}<small>Core</small>{:else if a.users.length}<small>
            Required
          </small>
        {:else}<button
            class="toggle"
            disabled={busy}
            onclick={async () => {
              if (!a.id) return;
              busy = true;
              failure = "";
              try {
                await editor.toggleModule(a.id);
              } catch (e) {
                failure = String(e);
              } finally {
                busy = false;
              }
            }}
          >
            {a.active ? "Disable" : "Enable"}
            {a.label}
          </button>{/if}
        {#if a.users.length}<details>
            <summary>
              Used by {a.users.length} resources
            </summary>{#each a.users as u}<p>{u}</p>{/each}
          </details>{/if}
      </article>
    {:else}<p>No matching packages</p>{/each}
  </div>
  <p>Applies to all scenes. Save the project to persist changes.</p>
</dialog>

<style>
  dialog {
    width: min(630px, 92vw);
    max-height: 80vh;
    background: #191d25;
    color: var(--text);
    border: 1px solid #434c5b;
    border-radius: 14px;
    padding: 20px;
    white-space: normal;
  }
  dialog::backdrop {
    background: #060910ab;
  }
  .heading,
  .filters {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .heading {
    font-size: 17px;
    font-weight: 600;
  }
  .heading button {
    margin-left: auto;
  }
  .filters {
    margin: 16px 0;
  }
  .filters input {
    flex: 1;
    min-width: 0;
  }
  button[aria-pressed="true"],
  .toggle {
    background: #25413f;
    color: #77ecd1;
  }
  article {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 6px;
    align-items: center;
    border-bottom: 1px solid #343a46;
    padding: 12px 4px;
  }
  details {
    grid-column: 1/-1;
    font-size: 12px;
  }
  summary {
    cursor: pointer;
  }
  p,
  code {
    font-size: 12px;
    color: #afbcd1;
    margin: 5px 0;
  }
  small,
  summary {
    color: #75d9cb;
  }
  .rows {
    max-height: 47vh;
    overflow: auto;
    margin-bottom: 12px;
  }
</style>
