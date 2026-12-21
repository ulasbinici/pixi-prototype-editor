<script lang="ts">
  import { round } from "../../keyframes";
  import { Play } from "lucide-svelte";
  import { modes, playbackMode } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.obj}
  {#if editor.obj.playback && editor.live}
    {#each editor.fxRows as { k, label, points }}
      <div class="line fx">
        <div class="property">
          <button
            class="fxAdd"
            disabled={editor.blocked(editor.obj)}
            title={"Add " + label.toLowerCase() + " key"}
            onclick={() => editor.editCue(k)}
          >
            <span>
              {points.some(({ pos }) => pos === round(editor.time)) ? "◆" : "+"}
            </span>{label}
          </button>
          <code>
            {k === "name"
              ? editor.live.name
              : k === "speed"
                ? editor.live.speed + "×"
                : k === "skin"
                  ? editor.live.skin
                  : (editor.live.held ? "Ⅱ " : "") + (editor.live.frame + 1)}
          </code>
        </div>
        <div class="lane">
          {#if k === "name"}
            {#each editor.fxBlocks as block, i}
              <span
                class={["fxBlock", { alt: i % 2 === 1 }]}
                style:left={(100 * block.time) / editor.span + "%"}
                style:width={(100 * block.width) / editor.span + "%"}
              >
                {block.name}
                <small>
                  · {modes[
                    playbackMode(editor.obj.playback, block.mode).value
                  ]}{(block.speed ?? block.clipSpeed)
                    ? " · " + (block.speed ?? block.clipSpeed) + "×"
                    : ""}
                </small>
              </span>
            {/each}
          {/if}
          <button
            class="surface"
            disabled={editor.blocked(editor.obj)}
            aria-label={"Scrub " + label.toLowerCase()}
            title="Double-click or right-click to add a key"
            onpointerdown={(e) => {
              if (e.button === 0) editor.scrub(e);
            }}
            ondblclick={(e) => editor.editCue(k, editor.atPointer(e))}
            oncontextmenu={(e) => {
              e.preventDefault();
              editor.editCue(k, editor.atPointer(e));
            }}
          ></button>
          {#each points as { c, pos }, i}
            {#if k !== "name"}
              <span
                class="fxValue"
                style:left={(100 * pos) / editor.span + "%"}
                style:width={(100 *
                  Math.max(0, (points[i + 1]?.pos ?? editor.span) - pos)) /
                  editor.span +
                  "%"}
              >
                {k === "speed"
                  ? c.speed + "×"
                  : k === "skin"
                    ? c.skin
                    : c.frame == null
                      ? "Play"
                      : "Hold " + (c.frame + 1)}
              </span>
            {/if}
            <button
              class={["keypoint", { picked: round(editor.time) === pos }]}
              disabled={editor.blocked(editor.obj)}
              style:left={(100 * pos) / editor.span + "%"}
              title={"Edit " + label.toLowerCase() + " key " + c.time}
              onpointerdown={(e) => editor.dragCue(e, k, c)}
              oncontextmenu={(e) => {
                e.preventDefault();
                editor.editCue(k, c.time);
              }}
              onkeydown={(e) => {
                if (e.key === "Delete") {
                  e.stopPropagation();
                  e.preventDefault();
                  editor.writeCue(k, c);
                }
              }}
              onclick={(e) => {
                if (!editor.skipClick || !e.detail) editor.editCue(k, c.time);
                editor.skipClick = false;
              }}
            >
              ◆
            </button>
          {/each}
          <mark
            style:left={Math.min(100, (100 * editor.time) / editor.span) + "%"}
          ></mark>
        </div>
      </div>
    {/each}
  {/if}
{/if}
