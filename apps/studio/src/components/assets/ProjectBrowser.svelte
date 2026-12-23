<script lang="ts">
  import {
    type BrowserEntry,
    validDirectory,
    projectEntries,
    projectFolders,
    directory,
    filename,
  } from "@orbit/core";
  import { FolderTree, Folder } from "lucide-svelte";
  import {
    ListFilter,
    ChevronDown,
    FileCode2,
    Grid2X2,
    List,
    Layers,
    Plus,
  } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { template } from "../../scripting/model";
  import AssetBrowser from "./AssetBrowser.svelte";
  import {
    destination,
    relocate,
    duplicateResource,
  } from "$editor/ProjectFiles";
  import Modal from "../ui/Modal.svelte";
  const editor = useEditor();
  const types = [
    "Images",
    "Sheets",
    "Spine",
    "Audio",
    "Fonts",
    "Prefabs",
    "Scenes",
    "Scripts",
  ];
  let selected = $state<string[]>([]),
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
  let tree = $state(false),
    location = $state("");
  const entries = $derived(projectEntries(editor.s, files, editor.workspaces));
  const dirs = $derived(projectFolders(entries, editor.directories));
  let action = $state(""),
    input = $state(""),
    problem = $state("");
  const picked = $derived(entries.find((f) => f.id === editor.pickedAsset));
  function promptAction(label: string, file?: BrowserEntry) {
    action = label;
    problem = "";
    input = file
      ? filename(file.path).replace(/(\.scene\.orbit|\.[^.]+)$/, "") +
        (label === "Duplicate" ? "Copy" : "")
      : label === "Rename folder"
        ? filename(location)
        : "";
    if (file?.kind === "Prefabs")
      input =
        file.name.replace(/\W+/g, "_") + (label === "Duplicate" ? "Copy" : "");
  }
  async function apply() {
    try {
      const value = input.trim();
      if (action === "New folder" || action === "Rename folder") {
        const path =
          (action === "New folder" ? location : directory(location)) +
          "/" +
          value;
        if (
          !validDirectory(path) ||
          value.includes("/") ||
          dirs.some((d) => d.toLowerCase() === path.toLowerCase())
        )
          throw Error(
            "Choose a unique folder name using letters, numbers or underscores.",
          );
        if (action === "Rename folder") renameFolder(location, path);
        else editor.directories = [...editor.directories, path];
        browse(path);
      } else if (picked) {
        const file = picked;
        const path = destination(file, directory(file.path), value);
        if (
          file.kind !== "Prefabs" &&
          entries.some((f) => f.path.toLowerCase() === path.toLowerCase())
        )
          throw Error("File already exists");
        if (action === "Duplicate")
          await duplicateResource(editor, file, path, value);
        else editor.update((d) => relocate(d, file, path, value));
      }
      action = "";
    } catch (err) {
      problem = String(err);
    }
  }
  function renameFolder(from: string, to: string) {
    if (entries.some((f) => f.path.startsWith(from + "/")))
      throw Error("Move contents first");
    editor.directories = editor.directories.map((d) =>
      d === from || d.startsWith(from + "/") ? to + d.slice(from.length) : d,
    );
  }
  function browse(path: string) {
    location = path;
    dir = path.startsWith("scripts/") ? path.slice(8) : "";
    editor.browseSheet("");
    editor.pickedAsset = "";
    menu = issue = "";
  }
  let filterButton: HTMLButtonElement;
  let popup: HTMLDivElement;
  function position() {
    const box = filterButton.getBoundingClientRect();
    const above = box.top > window.innerHeight - box.bottom;
    popup.style.left =
      Math.max(4, Math.min(box.left, window.innerWidth - 212)) + "px";
    popup.style.top = above ? "auto" : box.bottom + 4 + "px";
    popup.style.bottom = above
      ? window.innerHeight - box.top + 4 + "px"
      : "auto";
    popup.style.maxHeight =
      Math.max(box.top, window.innerHeight - box.bottom) - 10 + "px";
  }
  const scriptsOnly = $derived(
    selected.length === 1 && selected[0] === "Scripts",
  );
  $effect(() => {
    if (editor.tab === "Scripts") selected = ["Scripts"];
  });
  function match(kind: string, label: string, id: string) {
    const file = entries.find((f) => f.kind === kind && f.id === id);
    if (location && !file?.path.startsWith(location + "/")) return false;
    return (
      (!selected.length || selected.includes(kind)) &&
      label.toLowerCase().includes(query.trim().toLowerCase())
    );
  }
  function filter(kind?: string) {
    selected = !kind
      ? []
      : selected.includes(kind)
        ? selected.filter((k) => k !== kind)
        : [...selected, kind];

    editor.browseSheet("");
    dir = menu = issue = "";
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
  {#if tree}<nav aria-label="Project folders" class="tree">
      {#if location}<button
          title="New folder"
          onclick={() => promptAction("New folder")}
        >
          + Folder
        </button>
        {#if directory(location)}<button
            onclick={() => promptAction("Rename folder")}
          >
            Rename folder
          </button>
          <button
            disabled={dirs.some((d) => d.startsWith(location + "/")) ||
              entries.some((f) => f.path.startsWith(location + "/"))}
            onclick={() => {
              editor.directories = editor.directories.filter(
                (d) => d !== location,
              );
              browse(directory(location));
            }}
          >
            Delete empty folder
          </button>{/if}
      {/if}
      {#each ["", ...dirs] as path}
        <button
          title={path || "All files"}
          style:padding-left={8 +
            (path ? path.split("/").length : 0) * 12 +
            "px"}
          class={{ active: location === path }}
          onclick={() => browse(path)}
        >
          <Folder size={14} />{filename(path) || "All files"}
        </button>
      {/each}
    </nav>{/if}
  <div class={["files", { list }]} style:--thumb={size + "px"}>
    <div class="tools">
      <button
        title="Project folders"
        aria-pressed={tree}
        onclick={() => (tree = !tree)}
      >
        <FolderTree size={16} />
      </button>
      <button
        class={["filter", { active: !!selected.length }]}
        bind:this={filterButton}
        popovertarget="project-types"
        aria-label="Filter project files"
        onclick={position}
      >
        <ListFilter size={15} />{selected.length === 0
          ? "All types"
          : selected.length === 1
            ? selected[0]
            : selected.length + " types"}<ChevronDown size={13} />
      </button>
      <div popover="auto" id="project-types" bind:this={popup}>
        <button onclick={() => filter()}>All types <span>Reset</span></button>
        {#each types as kind}<label>
            <input
              type="checkbox"
              checked={selected.includes(kind)}
              onchange={() => filter(kind)}
            />{kind}
          </label>{/each}
      </div>
      {#if scriptsOnly && folders.length}
        <select aria-label="Script folder" bind:value={dir}>
          <option value="">All folders</option>{#each folders as path}<option
              value={path}
            >
              {path}
            </option>{/each}
        </select>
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
    {#if tree && picked && !editor.sheetId}
      <div class="fileActions">
        <span>{picked.name}</span>
        <button onclick={() => promptAction("Rename", picked)}>Rename</button>
        <button onclick={() => promptAction("Duplicate", picked)}>
          Duplicate
        </button>
        <button onclick={() => editor.removeAsset()}>Remove</button>
      </div>
    {/if}
    {#if scriptsOnly || menu || location.split("/")[0] === "scripts"}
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
      {#each files.filter((f) => match("Scripts", f, f) && (!scriptsOnly || !dir || f.startsWith(dir + "/"))) as file}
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
          <div class="frameBox fileIcon">
            <FileCode2 color="#75bdff" size={30} />
          </div>
          <span>{file}</span>
        </button>
      {/each}
      {#if selected.includes("Scenes") || (!selected.length && (editor.s.items.length || editor.workspaces.length > 1))}{#each editor.workspaces as ws, i}
          {#if match("Scenes", ws.doc.name, ws.path)}<button
              title={"Open scene " + ws.doc.name}
              onclick={() => editor.activate(editor.workspaces, i)}
            >
              <div class="frameBox fileIcon"><Layers /></div>
              <span>{ws.doc.name}</span>
            </button>{/if}
        {/each}{/if}
    </AssetBrowser>
  </div>
</div>

{#if action}
  <Modal
    title={action}
    {action}
    cancel={() => (action = "")}
    accept={apply}
    disabled={!input.trim()}
  >
    <label>
      Name<input
        aria-label="Project item name"
        bind:value={input}
        onkeydown={(ev) => {
          if (ev.key === "Enter" && input.trim()) void apply();
        }}
      />
    </label>
    {#if problem}<small role="alert">{problem}</small>{/if}
  </Modal>
{/if}

<style>
  .fileActions {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 10px;
  }
  .fileActions span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .fileActions button {
    padding: 4px 7px;
    background: #303640;
  }
  .tree {
    display: block;
    flex: 0 0 170px;
    overflow: auto;
    border-right: 1px solid var(--line);
    padding: 4px;
  }
  .tree button {
    width: 100%;
    justify-content: flex-start;
    font-size: 12px;
  }
  .tree button.active {
    background: #204345;
    color: var(--mint);
  }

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
  .filter {
    gap: 7px;
    flex: none;
  }
  #project-types {
    position: fixed;
    inset: auto;
    margin: 0;
    width: 204px;
    background: #20242d;
    border: 1px solid #394050;
    border-radius: 9px;
    padding: 5px;
    color: var(--text);
    box-shadow: 0 8px 26px #0007;
    overflow: auto;
  }
  #project-types label,
  #project-types button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 6px 9px;
    border-radius: 5px;
    cursor: pointer;
    font-size: 13px;
  }
  #project-types label:hover,
  #project-types label:focus-within {
    background: #303846;
  }
  #project-types label:has(:checked) {
    color: var(--mint);
  }
  #project-types button {
    justify-content: space-between;
    border-bottom: 1px solid var(--line);
  }
  #project-types span {
    color: var(--dim);
    font-size: 11px;
  }
  #project-types input {
    width: 15px;
    height: 15px;
    margin: 0;
    flex: none;
    accent-color: var(--mint);
  }
  .tools select {
    max-width: 180px;
  }
  .files:not(.list) .fileIcon :global(svg),
  .files:not(.list) :global(.assets .prefabIcon svg) {
    width: calc(var(--thumb) * 0.36);
    height: calc(var(--thumb) * 0.36);
    stroke-width: 1.5;
  }
  .fileIcon {
    display: grid;
    place-items: center;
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
  .tools > input {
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
  .files:not(.list) :global(.assets > button > :is(img, .frameBox, .waveBox)) {
    width: 100%;
    height: calc(var(--thumb) * 0.76);
    flex: none;
  }
  .files:not(.list) :global(.assets .assetBadge) {
    top: calc(var(--thumb) * 0.76 - 22px);
  }
  .files :global(.assets button > span:last-child) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .list :global(.assets .assetBadge) {
    display: none;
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
  .list :global(.waveBox),
  .list :global(.frameBox) {
    flex: none;
    width: 34px;
    height: 32px;
    padding: 1px;
  }
</style>
