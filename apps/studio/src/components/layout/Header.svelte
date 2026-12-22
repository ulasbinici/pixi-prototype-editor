<script lang="ts">
  import {
    Orbit,
    FolderOpen,
    Save,
    Download,
    Undo2,
    Redo2,
    FilePlus2,
  } from "lucide-svelte";
  import PackageManager from "./PackageManager.svelte";
  import FileMenu from "$components/layout/FileMenu.svelte";
  import PlaybackControls from "$components/layout/PlaybackControls.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { download } = editor.services.project;
</script>

<header inert={editor.opening || !editor.ready}>
  <strong><Orbit size={23} /> Orbit</strong>
  <FileMenu />
  <button
    onclick={() => {
      editor.fileMenu.open = false;
      editor.packagesOpen = true;
    }}
  >
    Package Manager
  </button>
  {#if editor.packagesOpen}<PackageManager />{/if}
  <button
    title="New scene"
    disabled={!editor.ready}
    onclick={async () => {
      if (
        await editor.ask({
          title: "New scene",
          message: "Start a new scene?",
          detail: "Your current scene will stay in this project.",
          action: "Create scene",
        })
      )
        editor.addScene();
    }}
  >
    <FilePlus2 />
  </button>
  <button
    title="Open project folder (Ctrl+O)"
    disabled={editor.saving}
    onclick={editor.chooseFolder}
  >
    <FolderOpen />
  </button>
  <button
    title={editor.folder ? "Save project folder" : "Save project ZIP"}
    disabled={!editor.ready || editor.saving}
    onclick={editor.saveCurrent}
  >
    <Save />
  </button>
  <i></i>
  <button
    title="Undo"
    disabled={!editor.past.length}
    onclick={() => editor.undo()}
  >
    <Undo2 />
  </button>
  <button
    title="Redo"
    disabled={!editor.future.length}
    onclick={() => editor.undo(true)}
  >
    <Redo2 />
  </button>
  <PlaybackControls />
  <button class="export" onclick={() => download(editor.s, false)}>
    <Download /> Export JSON
  </button>
</header>
