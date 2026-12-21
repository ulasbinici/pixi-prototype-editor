<script lang="ts">
  import { type Frame } from "../../keyframes";
  import { Grid2X2 } from "lucide-svelte";
  import { sprite } from "@orbit/core";
  import AnimationPanel from "../../AnimationPanel.svelte";
  import { playback } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.obj}
  <label>
    Texture<select
      aria-label="Texture source"
      value={editor.obj.asset}
      onchange={(e) => editor.changeAsset(e.currentTarget.value)}
    >
      {#each editor.s.assets.filter((a) => !a.spine) as a}<option value={a.id}>
          {a.frames ? "▦ " : ""}{a.name}
        </option>{/each}
    </select>
  </label>
  {#if editor.sourceAsset?.frames && editor.region}
    {#if editor.sourceAsset.animations && Object.keys(editor.sourceAsset.animations).length}
      <button
        class="add"
        onclick={() =>
          editor.obj?.playback
            ? editor.edit({
                playback: undefined,
                frame: editor.live?.key,
              })
            : editor.settingsFromAsset()}
      >
        {editor.obj.playback ? "Use static frame" : "Animate sprite"}
      </button>
    {/if}
    {#if editor.obj.playback}
      <AnimationPanel
        p={editor.obj.playback}
        asset={editor.sourceAsset}
        time={editor.solo ? editor.soloTime : editor.time}
        playing={editor.playing && editor.solo}
        settings={editor.soloSettings}
        change={editor.settings}
        keyAt={editor.editCue}
        locked={editor.blocked(editor.obj)}
        reorder={editor.reorder}
        toggle={editor.previewClip}
        stop={editor.stop}
        open={() => {
          editor.browseSheet(editor.obj!.asset);
          editor.adding = true;
        }}
      />
    {:else}
      <label>
        Frame<select
          aria-label="Sprite frame"
          value={editor.obj.frame}
          onchange={(e) => editor.edit({ frame: e.currentTarget.value })}
        >
          {#each editor.sourceAsset.frames as f}<option value={f.name}>
              {f.name}
            </option>{/each}
        </select>
      </label>
    {/if}<button
      class="sheetBrowse"
      onclick={() => editor.browseSheet(editor.obj!.asset)}
    >
      <Grid2X2 /> Browse frames · {editor.region.width} × {editor.region.height}
    </button>
  {/if}
{/if}
