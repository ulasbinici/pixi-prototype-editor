<script lang="ts">
  import ToolWindow from "$components/layout/ToolWindow.svelte";
  import WorkspaceLayout from "$components/layout/WorkspaceLayout.svelte";
  import Inspector from "$components/inspector/Inspector.svelte";
  import Hierarchy from "$components/hierarchy/Hierarchy.svelte";
  import Viewport from "$components/viewport/Viewport.svelte";
  import Header from "$components/layout/Header.svelte";
  import FileInputs from "$components/layout/FileInputs.svelte";
  import ToolBar from "$components/layout/ToolBar.svelte";
  import Footer from "$components/layout/Footer.svelte";
  import DialogHost from "$components/dialogs/DialogHost.svelte";
  import EditorEvents from "$components/layout/EditorEvents.svelte";
  import BottomPanel from "$components/layout/BottomPanel.svelte";
  import { createEditor } from "$editor/EditorContext.svelte";
  const editor = createEditor();
</script>

<EditorEvents />
{#if editor.demo}
  <div class="player">
    <Viewport />
    {#if !editor.playing}<button onclick={() => editor.toggle(true)}>
        {editor.message || "Play"}
      </button>{/if}
    <button
      class="expand"
      title="Fullscreen"
      onclick={() =>
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()}
    >
      ⛶
    </button>
  </div>
{:else}
  <Header />
  <FileInputs />
  <WorkspaceLayout>
    <ToolBar />
    <Hierarchy />
    <Viewport />
    <Inspector />
    <BottomPanel
    />{#if editor.panel && !editor.editingScript}{#key editor.panel}<ToolWindow
        />{/key}{/if}
  </WorkspaceLayout>
  <Footer />{/if}
<DialogHost />

<style>
  .player {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    background: #090b13;
  }
  .player :global(section),
  .player :global(.viewport) {
    position: absolute;
    inset: 0;
    background: #090b13;
  }
  .player :global(.bar) {
    display: none;
  }
  .player button {
    z-index: 10;
    background: #202734;
    padding: 10px;
  }
  .expand {
    position: absolute;
    right: 12px;
    bottom: 12px;
  }
</style>
