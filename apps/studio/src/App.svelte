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
<Footer />
<DialogHost />
