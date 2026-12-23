<script lang="ts">
  import {
    type BrowserEntry,
    validDirectory,
    projectEntries,
    projectFolders,
    directory,
    filename,
  } from "@orbit/core";
  import {
    ArrowLeft,
    ArrowRight,
    ChevronRight,
    FolderTree,
    Folder,
  } from "lucide-svelte";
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
  import ProjectMenu from "./ProjectMenu.svelte";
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
    actionFile = file;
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
      } else if (actionFile) {
        const file = actionFile;
        const path = destination(file, directory(file.path), value);
        if (
          file.kind !== "Prefabs" &&
          entries.some((f) => f.path.toLowerCase() === path.toLowerCase())
        )
          throw Error("File already exists");
        if (file.kind === "Scenes") {
          const active = editor.workspaces.findIndex(
            (w) => w.path === file.path,
          );
          if (active < 0) throw Error("Scene unavailable");
          editor.activate(editor.workspaces, active);
          if (action === "Duplicate") editor.duplicateScene();
          else editor.retirePath(file.path);
          editor.setPaths(
            new Map([[editor.workspaces[editor.activeScene].path, path]]),
          );
          editor.update((d) => (d.name = value));
        } else if (action === "Duplicate")
          await duplicateResource(editor, file, path, value);
        else moveFiles([{ file, path }], value);
      }
      action = "";
    } catch (err) {
      problem = String(err);
    }
  }
  function moveFiles(
    moves: { file: BrowserEntry; path: string }[],
    name?: string,
  ) {
    if (editor.compiling || editor.run || editor.saving)
      throw Error("Stop playback or wait for saving to finish.");
    const taken = new Set(entries.map((f) => f.path.toLowerCase()));
    for (const { file, path } of moves) {
      if (path !== file.path && taken.has(path.toLowerCase()))
        throw Error("Already exists: " + path);
      taken.add(path.toLowerCase());
    }
    const scenes = new Map<string, string>();
    const media = moves.filter(
      ({ file }) => file.kind !== "Scenes" && file.kind !== "Scripts",
    );
    for (const { file } of media) {
      const asset = editor.s.assets.find((a) => a.id === file.id);
      if (asset?.spine)
        for (const raw of Object.keys(
          editor.services.assets.rigFiles.get(file.id) ?? {},
        ))
          editor.retirePath(file.path + "/" + filename(raw));
      if (asset?.frames)
        editor.retirePath(asset.path.replace(/\.\w+$/, ".json"));
      const sibling =
        editor.s.sounds?.find((a) => a.id === file.id)?.map ??
        editor.s.fonts?.find((a) => a.id === file.id)?.page;
      if (sibling) editor.retirePath(sibling);
    }
    if (media.length)
      editor.update((d) => {
        for (const { file, path } of media) relocate(d, file, path, name);
      });
    for (const { file, path } of moves) {
      if (file.kind === "Scenes") scenes.set(file.path, path);
      if (file.kind === "Scripts") {
        const error = editor.reviseScript(file.id, path.slice(8));
        if (error) throw Error(error);
      }
      editor.retirePath(file.path);
    }
    if (scenes.size) editor.setPaths(scenes);
  }
  function renameFolder(from: string, to: string) {
    if (
      !directory(from) ||
      to === from ||
      to.startsWith(from + "/") ||
      !validDirectory(to) ||
      from.split("/")[0] !== to.split("/")[0]
    )
      throw Error("Choose another folder under the same root.");
    if (dirs.some((d) => d.toLowerCase() === to.toLowerCase()))
      throw Error("Folder already exists");
    const moved = entries
      .filter((f) => f.path.startsWith(from + "/"))
      .map((file) => ({
        file,
        path: destination(file, to + directory(file.path).slice(from.length)),
      }));
    moveFiles(moved);
    editor.directories = [
      ...new Set([
        ...editor.directories.map((d) =>
          d === from || d.startsWith(from + "/")
            ? to + d.slice(from.length)
            : d,
        ),
        to,
      ]),
    ];
  }
  let warning = $state("");
  let actionFile = $state.raw<BrowserEntry>();
  type Action = { label: string; run: () => unknown; disabled?: boolean };
  let popupMenu = $state.raw<{
    x: number;
    y: number;
    title: string;
    items: Action[];
  }>();
  function context(ev: MouseEvent) {
    if (editor.run || editor.saving || editor.compiling || editor.sheetId)
      return;
    const target = ev.target as Element;
    const folder =
      target.closest<HTMLElement>("[data-directory]")?.dataset.directory;
    const id = target.closest<HTMLElement>("[data-file]")?.dataset.file;
    const file = entries.find((f) => f.id === id);
    if (file?.kind === "Scripts" || (!file && folder === undefined)) return;
    ev.preventDefault();
    const items: Action[] = [];
    if (file) {
      const scene = file.kind === "Scenes";
      const index = editor.workspaces.findIndex((w) => w.path === file.path);
      if (scene)
        items.push({
          label: "Open scene",
          run: () => editor.activate(editor.workspaces, index),
        });
      else editor.pickedAsset = file.id;
      items.push(
        {
          label: "Show in folder",
          run: () => {
            tree = true;
            browse(directory(file.path));
          },
        },
        { label: "Rename", run: () => promptAction("Rename", file) },
        { label: "Duplicate", run: () => promptAction("Duplicate", file) },
        {
          label: scene ? "Delete scene" : "Remove",
          disabled: scene && editor.workspaces.length === 1,
          run: () => {
            if (scene) {
              editor.activate(editor.workspaces, index);
              void editor.deleteScene();
            } else {
              editor.pickedAsset = file.id;
              void editor.removeAsset();
            }
          },
        },
      );
    } else if (folder) {
      const path = folder;
      items.push({
        label: "New folder",
        run: () => {
          browse(path);
          promptAction("New folder");
        },
      });
      if (path.startsWith("scenes"))
        items.push({
          label: "New scene",
          run: () => {
            editor.addScene();
            const current = editor.workspaces[editor.activeScene].path;
            editor.setPaths(
              new Map([[current, path + "/" + filename(current)]]),
            );
            browse(path);
          },
        });
      if (directory(path))
        items.push(
          {
            label: "Rename folder",
            run: () => {
              browse(path);
              promptAction("Rename folder");
            },
          },
          {
            label: "Delete empty folder",
            disabled:
              entries.some((f) => f.path.startsWith(path + "/")) ||
              dirs.some((d) => d.startsWith(path + "/")),
            run: () => {
              editor.directories = editor.directories.filter((d) => d !== path);
              browse(directory(path));
            },
          },
        );
    }
    if (items.length)
      popupMenu = {
        x: ev.clientX,
        y: ev.clientY,
        title: file?.name ?? folder!,
        items,
      };
  }
  function dragFile(event: DragEvent) {
    const id = (event.target as Element).closest<HTMLElement>("[data-file]")
      ?.dataset.file;
    if (id) event.dataTransfer?.setData("orbit-browser", id);
  }
  function drop(event: DragEvent, parent: string) {
    event.preventDefault();
    event.stopPropagation();
    warning = "";
    try {
      const from = event.dataTransfer?.getData("orbit-directory");
      if (from) {
        const path = parent + "/" + filename(from);
        renameFolder(from, path);
        browse(path);
        return;
      }
      const id = event.dataTransfer?.getData("orbit-browser");
      const file = entries.find((f) => f.id === id);
      if (file && directory(file.path) !== parent) {
        moveFiles([{ file, path: destination(file, parent) }]);
        browse(parent);
      }
    } catch (err) {
      warning = String(err);
    }
  }
  let trail = $state([""]),
    cursor = $state(0);
  const crumbs = $derived(
    location
      ? location
          .split("/")
          .map((_, i, parts) => parts.slice(0, i + 1).join("/"))
      : [],
  );
  function travel(direction: number) {
    cursor += direction;
    browse(trail[cursor], false);
  }
  function browse(path: string, record = true) {
    if (path && !dirs.includes(path)) path = "";
    if (record && location !== path) {
      trail = [
        ...trail.slice(0, cursor + 1).filter((p) => !p || dirs.includes(p)),
        path,
      ];
      cursor = trail.length - 1;
    }
    warning = "";
    location = path;
    dir = path.startsWith("scripts/") ? path.slice(8) : "";
    editor.browseSheet("");
    editor.pickedAsset = "";
    menu = issue = "";
  }
  $effect(() => {
    if (location && !dirs.includes(location)) browse("", false);
  });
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
      (label + " " + (file?.path ?? ""))
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  }
  function filter(kind?: string) {
    selected = !kind
      ? []
      : selected.includes(kind)
        ? selected.filter((k) => k !== kind)
        : [...selected, kind];

    editor.browseSheet("");
    menu = issue = "";
    dir = location.startsWith("scripts/") ? location.slice(8) : "";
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

<div
  class="browser"
  oncontextmenu={context}
  ondragstart={dragFile}
  role="group"
  aria-label="Project files"
>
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
          data-directory={path}
          title={path || "All files"}
          draggable={!!directory(path)}
          ondragstart={(event) =>
            event.dataTransfer?.setData("orbit-directory", path)}
          ondragover={(event) => event.preventDefault()}
          ondrop={(event) => drop(event, path)}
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
    {#if warning}<small role="alert">
        {warning}<button onclick={() => (warning = "")}>×</button>
      </small>{/if}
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
      {#if scriptsOnly && folders.length && !location}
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
    {#if tree || location}
      <div class="crumbs" role="group" aria-label="Project path">
        <button
          title="Back in project"
          disabled={!cursor}
          onclick={() => travel(-1)}
        >
          <ArrowLeft size={14} />
        </button>
        <button
          title="Forward in project"
          disabled={cursor === trail.length - 1}
          onclick={() => travel(1)}
        >
          <ArrowRight size={14} />
        </button>
        <button onclick={() => browse("")}>Project</button>
        {#each crumbs as path}<ChevronRight size={12} /><button
            onclick={() => browse(path)}
          >
            {filename(path)}
          </button>{/each}
      </div>
    {/if}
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
          data-file={file}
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
              draggable="true"
              data-file={ws.path}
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

{#if popupMenu}<ProjectMenu
    {...popupMenu}
    close={() => (popupMenu = undefined)}
  />{/if}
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
  .crumbs {
    display: flex;
    align-items: center;
    color: var(--dim);
    gap: 2px;
    overflow: auto;
    flex: none;
    padding: 1px 8px;
    font-size: 12px;
  }
  .crumbs button {
    padding: 3px 5px;
  }
  .crumbs button:last-child {
    color: var(--mint);
  }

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
