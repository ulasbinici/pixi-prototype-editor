<script lang="ts">
  import type { Sources } from "../../scripting/model";
  import { template } from "../../scripting/model";
  import { Plus, Copy, FileCode2 } from "lucide-svelte";
  let {
    sources,
    active = $bindable(),
    change,
    logs,
    clear,
    status,
    running,
  }: {
    sources: Sources;
    active: string;
    change: (name: string, code: string) => void;
    logs: string[];
    clear: () => void;
    status: string;
    running: boolean;
  } = $props();

  let name = $state(""),
    issue = $state("");
  function create(copy = false) {
    const base = name.trim().replace(/\.ts$/, "");
    const file = base + ".ts";
    if (!/^[A-Za-z_]\w*$/.test(base) || Object.hasOwn(sources, file)) {
      issue = "Choose a unique TypeScript filename";
      return;
    }
    change(file, copy ? sources[active] : template(base));
    active = file;
    name = "";
    issue = "";
  }
</script>

<div class="scriptGrid">
  <div class="library">
    <form
      onsubmit={(e) => {
        e.preventDefault();
        create();
      }}
    >
      <input
        aria-label="Script name"
        placeholder="New script"
        bind:value={name}
        disabled={running}
      />
      <button title="Create TypeScript file" disabled={running}>
        <Plus size={14} />
      </button>
      <button
        type="button"
        title="Copy script to new file"
        disabled={running || !active}
        onclick={() => create(true)}
      >
        <Copy size={14} />
      </button>
    </form>
    {#if issue}<small>{issue}</small>{/if}
    {#each Object.keys(sources) as file}
      <button
        title={"Open " + file}
        disabled={running}
        class={{ active: file === active }}
        onclick={() => (active = file)}
      >
        <FileCode2 size={15} />{file}
      </button>
    {/each}
  </div>

  <div class="console">
    <div>Console<button onclick={clear}>Clear</button></div>
    {#if active}<pre>{status}</pre>{/if}
    {#each logs as line}<pre>{line}</pre>{/each}
  </div>
</div>

<style>
  .scriptGrid {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(220px, 30%) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    background: #171a21;
  }
  .library,
  .console {
    overflow: auto;
    padding: 8px;
  }
  .library form,
  .console div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
  }
  .library button {
    padding: 5px;
    white-space: nowrap;
    max-width: 100%;
    overflow: hidden;
  }
  .library {
    border-right: 1px solid var(--line);
  }
  .library input {
    min-width: 0;
    flex: 1;
  }
  .library form {
    gap: 4px;
  }

  .console pre {
    font: 12px/1.5 monospace;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    color: #b6c9de;
  }
</style>
