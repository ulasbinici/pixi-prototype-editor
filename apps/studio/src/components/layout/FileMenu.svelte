<script lang="ts">
  import { folderPicker } from "../../services/project/folder";
  import { useEditor } from "$editor/EditorContext.svelte";
  import BuildSettings from "../dialogs/BuildSettings.svelte";
  let building = $state(false);
  const editor = useEditor();
</script>

<details class="fileMenu" bind:this={editor.fileMenu}>
  <summary>File ▾</summary>
  <div>
    <button disabled={editor.saving} onclick={editor.chooseFolder}>
      Open Project Folder…
    </button>
    <button
      disabled={editor.saving}
      onclick={() => {
        editor.fileMenu.open = false;
        editor.project.click();
      }}
    >
      Open Project ZIP…
    </button>
    {#if folderPicker}
      <button disabled={editor.saving} onclick={() => editor.saveFolder(true)}>
        Save Project to Folder…
      </button>
      {#if editor.folder}<button
          disabled={editor.saving}
          onclick={() => editor.saveFolder()}
        >
          Save · {editor.folder.handle.name}
        </button>{/if}
    {/if}
    <button
      onclick={() => {
        editor.fileMenu.open = false;
        editor.saveProject();
      }}
    >
      Download ZIP
    </button>
    <button onclick={editor.exportDeveloperProject}>
      Export Developer ZIP
    </button>
    <button
      onclick={() => {
        editor.fileMenu.open = false;
        building = true;
      }}
    >
      Build Web Game…
    </button>
  </div>
</details>

{#if building}<BuildSettings close={() => (building = false)} />{/if}
