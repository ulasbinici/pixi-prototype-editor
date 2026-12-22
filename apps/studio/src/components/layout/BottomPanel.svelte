<script lang="ts">
  import ParticleEditor from "../particles/ParticleEditor.svelte";
  import { Sparkles } from "lucide-svelte";
  import TilePalette from "../tiles/TilePalette.svelte";
  import { Film, Folder, Grid2x2 } from "lucide-svelte";
  import ScriptPanel from "$components/scripts/ScriptPanel.svelte";
  import { FileCode2 } from "lucide-svelte";
  import AssetManifest from "$components/assets/AssetManifest.svelte";
  import AssetBrowser from "$components/assets/AssetBrowser.svelte";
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
    </button><button
      class={{ chosen: editor.tab === "Tiles" }}
      onclick={() => editor.openTiles()}
    >
      <Grid2x2 /> Tile Palette
    </button><button
      class={{ chosen: editor.tab === "Particles" }}
      onclick={() => (editor.tab = "Particles")}
    >
      <Sparkles /> Particles
    </button><b></b>
    {#if editor.tab === "Assets"}
      <button
        class={{ chosen: manifest }}
        aria-pressed={manifest}
        onclick={() => (manifest = !manifest)}
      >
        Manifest
      </button>
      {#if !manifest}<AssetToolbar />{/if}
    {:else if editor.tab === "Scripts"}
      <small>
        {editor.compiling
          ? "Compiling…"
          : editor.run
            ? "Run · Stop to edit"
            : "TypeScript · Run with ▶ ∞"}
      </small>
    {:else if editor.tab === "Tiles"}<small>
        {editor.obj?.tilemap ? editor.obj.name : ""}
      </small>{:else if editor.tab === "Particles"}<small>
        {editor.obj?.name ?? "Select an object or create an emitter"}
      </small>{:else}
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
      status={editor.scriptStatus}
      running={!!editor.run || editor.compiling}
    />
  {:else if editor.tab === "Particles"}<ParticleEditor
    />{:else if editor.tab === "Tiles"}<TilePalette
    />{:else if editor.tab === "Assets"}
    {#if manifest}<AssetManifest
        reveal={(id) => {
          editor.browseSheet("");
          editor.pickedAsset = id;
          manifest = false;
        }}
      />{:else}<AssetBrowser />{/if}
  {:else}
    <Timeline />
  {/if}
</div>
