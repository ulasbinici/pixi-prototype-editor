<script lang="ts">
  import type { Sources, FieldSpec } from "../../scripting/model";
  import { template } from "../../scripting/model";
  import { Plus, Copy, FileCode2 } from "lucide-svelte";
  let {
    sources,
    active = $bindable(),
    change,
    logs,
    clear,
    bindFields,
    running,
  }: {
    sources: Sources;
    active: string;
    change: (name: string, code: string) => void;
    logs: string[];
    clear: () => void;
    bindFields: (name: string, fields: FieldSpec[]) => void;
    running: boolean;
  } = $props();
  let host: HTMLDivElement;
  let name = $state(""),
    status = $state(""),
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
  $effect(() => {
    const file = active;
    if (!file || !host) return;
    let disposed = false,
      release: (() => void) | undefined,
      timer: ReturnType<typeof setTimeout>;
    let revision = 0;
    status = "Loading TypeScript…";
    import("../../scripting/ide")
      .then((ide) => {
        if (disposed) return;
        async function analyze(code: string) {
          const version = ++revision;
          const result = await ide.inspect(file, code);
          if (disposed || version !== revision) return;
          bindFields(file, result.fields);
          status = result.errors.join("\n") || "TypeScript · No errors";
        }
        release = ide.mount(host, file, sources[file], (code) => {
          change(file, code);
          clearTimeout(timer);
          revision++;
          status = "Checking…";
          timer = setTimeout(
            () => analyze(code).catch((e) => (status = String(e))),
            350,
          );
        });
        return analyze(sources[file]);
      })
      .catch((e) => (status = String(e)));
    return () => {
      disposed = true;
      clearTimeout(timer);
      release?.();
    };
  });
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
        class={{ active: file === active }}
        onclick={() => (active = file)}
      >
        <FileCode2 size={15} />{file}
      </button>
    {/each}
  </div>
  <div class="source" bind:this={host} inert={running}></div>
  <div class="console">
    <div>Console<button onclick={clear}>Clear</button></div>
    <pre>{status}</pre>
    {#each logs as line}<pre>{line}</pre>{/each}
  </div>
</div>

<style>
  .scriptGrid {
    height: calc(100% - 39px);
    display: grid;
    grid-template-columns: minmax(145px, 18%) minmax(0, 1fr) minmax(190px, 23%);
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
  }
  .source {
    min-width: 0;
    overflow: hidden;
  }
  .console pre {
    font: 12px/1.5 monospace;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    color: #b6c9de;
  }
</style>
