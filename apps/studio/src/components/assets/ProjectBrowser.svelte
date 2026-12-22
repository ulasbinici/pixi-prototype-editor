<script lang="ts">
  import {
    Folder,
    FileCode2,
    Grid2X2,
    List,
    Layers,
    Plus,
  } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { template } from "../../scripting/model";
  import AssetBrowser from "./AssetBrowser.svelte";
  const editor = useEditor();
  const types = [
    "All",
    "Images",
    "Sheets",
    "Spine",
    "Audio",
    "Fonts",
    "Prefabs",
    "Scenes",
    "Scripts",
  ];
  let group = $state("All"),
    query = $state(""),
    list = $state(false),
    size = $state(92),
    name = $state(""),
    issue = $state(""),
    menu = $state(""),
    dir = $state("");
  const files = $derived(Object.keys(editor.sources).sort());
  const folders = $derived([
    ...new Set(
      files.flatMap((file) =>
        file
          .split("/")
          .slice(0, -1)
          .map((_, i) =>
            file
              .split("/")
              .slice(0, i + 1)
              .join("/"),
          ),
      ),
    ),
  ]);
  const category = $derived(editor.tab === "Scripts" ? "Scripts" : group);
  function match(kind: string, label: string) {
    return (
      (category === "All" || category === kind) &&
      label.toLowerCase().includes(query.trim().toLowerCase())
    );
  }
  function go(kind: string, path = "") {
    editor.browseSheet("");
    editor.tab = "Assets";
    group = kind;
    dir = path;
    query = "";
    menu = "";
    issue = "";
    editor.pickedAsset = "";
  }
  function create(copy?: string, rename = false) {
    const base = name.trim().replace(/\.ts$/, "");
    const file = (dir && !base.includes("/") ? dir + "/" : "") + base + ".ts";
    if (
      !/^(?:[A-Za-z_]\w*\/)*[A-Za-z_]\w*\.ts$/.test(file) ||
      files.some((x) => x.toLowerCase() === file.toLowerCase())
    ) {
      issue = "Enter a unique name, e.g. Actors/Jump";
      return;
    }
    if (rename && copy) {
      issue = editor.reviseScript(copy, file);
      if (issue) return;
    } else
      editor.changeScript(
        file,
        copy ? editor.sources[copy] : template(base.split("/").at(-1)!),
      );
    dir = file.split("/").slice(0, -1).join("/");
    editor.showScript(file);
    issue = name = menu = "";
  }
</script>

<div class="browser">
  <div class="tree">
    {#each types as kind}
      <button
        class={{ active: kind === category && !(kind === "Scripts" && dir) }}
        onclick={() => go(kind)}
      >
        <Folder size={14} />{kind}
      </button>
      {#if kind === "Scripts"}{#each folders as path}<button
            title={path}
            class={{ active: dir === path }}
            style:padding-left={path.split("/").length * 12 + "px"}
            onclick={() => go("Scripts", path)}
          >
            <Folder size={13} />{path.split("/").at(-1)}
          </button>{/each}{/if}
    {/each}
  </div>
  <div class={["files", { list }]} style:--thumb={size + "px"}>
    <div class="tools">
      <button onclick={() => go("All")}>Root</button> /
      <button aria-label={"Browse " + category} onclick={() => go(category)}>
        {category}
      </button>
      {#if dir}
        {#each dir.split("/") as part, index}
          / <button
            onclick={() =>
              go(
                "Scripts",
                dir
                  .split("/")
                  .slice(0, index + 1)
                  .join("/"),
              )}
          >
            {part}
          </button>
        {/each}
      {/if}
      <input
        type="search"
        aria-label="Search project"
        placeholder="Search project"
        bind:value={query}
      />
      {#if !list}<input
          type="range"
          aria-label="Thumbnail size"
          min="64"
          max="144"
          bind:value={size}
        />{/if}
      <button
        title="Thumbnails"
        class={{ active: !list }}
        onclick={() => (list = false)}
      >
        <Grid2X2 size={15} />
      </button>
      <button
        title="List view"
        class={{ active: list }}
        onclick={() => (list = true)}
      >
        <List size={16} />
      </button>
    </div>
    {#if category === "Scripts" || menu}
      <form
        onsubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <input
          aria-label="Script name"
          placeholder="Name or Folder/Name"
          bind:value={name}
        />
        <button
          title="Create TypeScript file"
          disabled={!!editor.run || editor.compiling}
        >
          <Plus size={14} />New script
        </button>
        {#if menu}
          <span>{menu}</span>
          <button type="button" onclick={() => create(menu, true)}>
            Rename / move
          </button>
          <button
            type="button"
            onclick={() => {
              if (!name) name = menu.replace(/\.ts$/, "Copy");
              create(menu);
            }}
          >
            Duplicate
          </button>
          <button
            type="button"
            onclick={async () => {
              const file = menu;
              if (
                await editor.ask({
                  title: "Delete script",
                  message:
                    "Remove " +
                    file +
                    " from the project and on next folder save?",
                  detail: "This cannot be undone.",
                  action: "Delete",
                })
              ) {
                issue = editor.reviseScript(file);
                if (!issue) menu = "";
              }
            }}
          >
            Delete
          </button>
          <button type="button" onclick={() => (menu = "")}>×</button>
        {/if}
        {#if issue}<small>{issue}</small>{/if}
      </form>{/if}
    {#if editor.editingScript}<small class="diagnostic">
        {editor.scriptStatus}
      </small>{/if}
    <AssetBrowser {match}>
      {#each files.filter((f) => match("Scripts", f) && (!dir || f.startsWith(dir + "/"))) as file}
        <button
          title={"Open " + file}
          disabled={!!editor.run || editor.compiling}
          class={{ active: editor.editingScript && file === editor.scriptFile }}
          draggable="true"
          ondragstart={(e) => e.dataTransfer?.setData("orbit-script", file)}
          onclick={() => {
            menu = "";
            editor.browseSheet("");
            editor.showScript(file);
          }}
          oncontextmenu={(e) => {
            e.preventDefault();
            menu = file;
            name = "";
            issue = "";
          }}
        >
          <FileCode2 color="#75bdff" size={29} /><span>{file}</span>
        </button>
      {/each}
      {#if category === "Scenes"}{#each editor.workspaces as ws, i}
          {#if match("Scenes", ws.doc.name)}<button
              title={"Open scene " + ws.doc.name}
              onclick={() => editor.activate(editor.workspaces, i)}
            >
              <Layers /><span>{ws.doc.name}</span>
            </button>{/if}
        {/each}{/if}
    </AssetBrowser>
  </div>
</div>

<style>
  .browser,
  .files {
    display: flex;
    min-height: 0;
    min-width: 0;
    flex: 1;
  }
  .files {
    flex-direction: column;
  }
  .tree {
    width: 120px;
    overflow: auto;
    padding: 4px;
    border-right: 1px solid var(--line);
  }
  .tree button {
    width: 100%;
    justify-content: start;
    font-size: 12px;
    gap: 6px;
  }
  .tools,
  form {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 9px;
    min-height: 34px;
    overflow: auto;
    white-space: nowrap;
    font-size: 12px;
    color: var(--dim);
  }
  .tools input {
    height: 25px;
    max-width: 210px;
    margin-left: auto;
  }
  .tools input[type="range"] {
    max-width: 90px;
    margin: 0;
  }
  form input {
    max-width: 205px;
    min-width: 120px;
  }
  button.active {
    background: #203e42;
    color: var(--mint);
  }
  .diagnostic {
    padding: 0 12px;
    overflow: auto;
    max-height: 44px;
    flex: none;
  }
  .files :global(.assets > button) {
    width: var(--thumb);
    min-height: 56px;
    justify-content: center;
  }
  .files :global(.assets > button > img) {
    width: 100%;
    height: calc(var(--thumb) * 0.76);
  }
  .list :global(.assets) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 3px;
  }
  .list :global(.assets > button) {
    width: 100%;
    min-height: 36px;
    height: 36px;
    flex-direction: row;
    justify-content: start;
    gap: 10px;
    padding: 2px 8px;
    overflow: hidden;
  }
  .list :global(.assets > button > img),
  .list :global(.frameBox) {
    width: 34px;
    height: 32px;
    padding: 1px;
  }
</style>
