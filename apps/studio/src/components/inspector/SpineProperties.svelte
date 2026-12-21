<script lang="ts">
  import { Play, Pause, Square } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { bounds } = editor.services.renderer;
</script>

{#if editor.obj}
  {#if editor.sourceAsset?.spine && editor.obj.playback && editor.live}
    <h4>Spine · 4.2</h4>
    <div class="controlsSpine">
      <button onclick={() => editor.editCue("name")}> + Animation </button>
      <button
        disabled={!editor.sourceAsset.spine.skins.length}
        onclick={() => editor.editCue("skin")}
      >
        + Skin
      </button>
      <button onclick={() => editor.editCue("speed")}>+ Speed</button>
    </div>
    <label>
      Animation<select
        aria-label="Spine animation"
        value={editor.obj.playback.name}
        onchange={(e) => editor.settings({ name: e.currentTarget.value })}
      >
        {#each Object.keys(editor.sourceAsset.spine.clips) as name}<option>
            {name}
          </option>{/each}
      </select>
    </label>
    <label>
      Skin<select
        aria-label="Spine skin"
        value={editor.obj.playback.skin}
        onchange={(e) => editor.settings({ skin: e.currentTarget.value })}
      >
        {#each editor.sourceAsset.spine.skins as skin}<option>
            {skin}
          </option>{/each}
      </select>
    </label>
    <div class="props">
      <label>
        Speed<input
          type="number"
          min=".01"
          step=".1"
          value={editor.obj.playback.speed}
          onchange={(e) =>
            editor.settings({
              speed: Math.max(0.01, +e.currentTarget.value),
            })}
        />
      </label>
      <label>
        Mix (s)<input
          type="number"
          min="0"
          step=".05"
          value={editor.obj.playback.mix}
          onchange={(e) =>
            editor.settings({
              mix: Math.max(0, +e.currentTarget.value),
            })}
        />
      </label>
      <label>
        Track<input
          type="number"
          min="0"
          max="31"
          value={editor.obj.playback.track}
          onchange={(e) =>
            editor.settings({
              track: Math.max(
                0,
                Math.min(31, Math.floor(+e.currentTarget.value)),
              ),
            })}
        />
      </label>
    </div>
    <div class="rigChecks">
      <label>
        <input
          type="checkbox"
          checked={editor.obj.playback.loop}
          onchange={(e) => editor.settings({ loop: e.currentTarget.checked })}
        />Loop
      </label>
      <label>
        <input
          type="checkbox"
          checked={editor.obj.playback.autoPlay}
          onchange={(e) =>
            editor.settings({ autoPlay: e.currentTarget.checked })}
        />Auto Play
      </label>
      <label>
        <input
          type="checkbox"
          checked={editor.debugRig === editor.selected}
          onchange={(e) =>
            (editor.debugRig = e.currentTarget.checked ? editor.selected : "")}
        />Debug bones &amp; bounds
      </label>
    </div>
    <label>
      Preview time
      <input
        type="range"
        aria-label="Spine preview time"
        min="0"
        step=".001"
        max={editor.sourceAsset.spine.clips[editor.obj.playback.name] /
          editor.obj.playback.speed}
        value={editor.solo
          ? editor.obj.playback.loop && !editor.scrubbingClip
            ? editor.soloTime %
              (editor.sourceAsset.spine.clips[editor.obj.playback.name] /
                editor.obj.playback.speed || 1)
            : editor.soloTime
          : 0}
        oninput={(e) => {
          if (!editor.solo) editor.stop();
          editor.solo = true;
          editor.scrubbingClip = true;
          editor.playing = false;
          editor.soloTime = +e.currentTarget.value;
        }}
      />
    </label>
    <div class="controlsSpine">
      <button title="Preview Spine" onclick={editor.previewClip}>
        {#if editor.playing && editor.solo}<Pause />{:else}<Play />{/if}
      </button>
      <button title="Reset Spine" onclick={editor.stop}>
        <Square />
      </button>
      <small>
        {editor.live.name} · {editor.sourceAsset.spine.clips[
          editor.live.name
        ].toFixed(2)} s
      </small>
    </div>
  {/if}{/if}
