<script lang="ts">
  import { Film, Folder } from "lucide-svelte";
  import ScriptPanel from "$components/scripts/ScriptPanel.svelte";
  import { FileCode2 } from "lucide-svelte";
  import AssetBrowser from "$components/assets/AssetBrowser.svelte";
  import AssetToolbar from "$components/assets/AssetToolbar.svelte";
  import Timeline from "$components/timeline/Timeline.svelte";
  import TimelineToolbar from "$components/timeline/TimelineToolbar.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<div
  class="bottom"
  role="region"
  ondrop={(e) => editor.drop(e, false)}
  ondragover={(e) => e.preventDefault()}
>
  <div class="tabs">
    <button
      class={{ chosen: editor.tab === "Assets" }}
      onclick={() => {
        editor.stop();
        editor.tab = "Assets";
      }}
    >
      <Folder /> Assets
    </button>
    <button
      class={{ chosen: editor.tab === "Timeline" }}
      onclick={() => (editor.tab = "Timeline")}
    >
      <Film /> Timeline
    </button>
    <button
      class={{ chosen: editor.tab === "Scripts" }}
      onclick={() => (editor.tab = "Scripts")}
    >
      <FileCode2 /> Scripts
    </button><b></b>
    {#if editor.tab === "Assets"}
      <AssetToolbar />
    {:else if editor.tab === "Scripts"}
      <small>
        {editor.compiling
          ? "Compiling…"
          : editor.run
            ? "Run · Stop to edit"
            : "TypeScript · Run with ▶ ∞"}
      </small>
    {:else}
      <TimelineToolbar />
    {/if}
  </div>
  {#if editor.tab === "Scripts"}
    <ScriptPanel
      sources={editor.sources}
      bind:active={editor.scriptFile}
      change={editor.changeScript}
      logs={editor.logs}
      clear={() => (editor.logs = [])}
      bindFields={editor.storeFields}
      running={!!editor.run || editor.compiling}
    />
  {:else if editor.tab === "Assets"}
    <AssetBrowser />
  {:else}
    <Timeline />
  {/if}
</div>
