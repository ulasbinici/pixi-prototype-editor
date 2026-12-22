<script lang="ts">
  import { Film, Folder } from "lucide-svelte";
  import ProjectBrowser from "$components/assets/ProjectBrowser.svelte";
  import { FileCode2 } from "lucide-svelte";
  import AssetManifest from "$components/assets/AssetManifest.svelte";
  import AssetToolbar from "$components/assets/AssetToolbar.svelte";
  import Timeline from "$components/timeline/Timeline.svelte";
  import TimelineToolbar from "$components/timeline/TimelineToolbar.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  let manifest = $state(false);
</script>

<div
  class="bottom"
  role="region"
  ondrop={(e) => editor.drop(e, false)}
  ondragover={(e) => e.preventDefault()}
>
  <div class="tabs">
    <button
      class={{ chosen: editor.tab === "Assets" || editor.tab === "Scripts" }}
      onclick={() => {
        editor.stop();
        editor.tab = "Assets";
      }}
    >
      <Folder /> Project
    </button>
    <button
      class={{ chosen: editor.tab === "Timeline" }}
      onclick={() => (editor.tab = "Timeline")}
    >
      <Film /> Timeline
    </button>
    <button
      class={{ chosen: editor.tab === "Console" }}
      onclick={() => (editor.tab = "Console")}
    >
      <FileCode2 /> Console
    </button><b></b>
    {#if editor.tab === "Assets" || editor.tab === "Scripts"}
      <button
        class={{ chosen: manifest }}
        aria-pressed={manifest}
        onclick={() => (manifest = !manifest)}
      >
        Manifest
      </button>
      {#if !manifest}<AssetToolbar />{/if}
    {:else if editor.tab === "Console"}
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
  {#if editor.tab === "Console"}
    <div class="console">
      <button onclick={() => (editor.logs = [])}>Clear</button>
      <pre>{editor.scriptStatus}</pre>
      {#each editor.logs as line}<pre>{line}</pre>{/each}
    </div>
  {:else if editor.tab === "Assets" || editor.tab === "Scripts"}
    {#if manifest}<AssetManifest
        reveal={(id) => {
          editor.browseSheet("");
          editor.pickedAsset = id;
          manifest = false;
        }}
      />{:else}<ProjectBrowser />{/if}
  {:else}
    <Timeline />
  {/if}
</div>

<style>
  .console {
    overflow: auto;
    padding: 8px;
    font: 12px monospace;
  }
  .console pre {
    white-space: pre-wrap;
  }
  .tabs {
    overflow-x: auto;
    flex: none;
  }
  .tabs :global(button) {
    flex: none;
  }
</style>
