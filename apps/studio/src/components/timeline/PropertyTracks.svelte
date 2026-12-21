<script lang="ts">
  import { names, round } from "$editor/keyframes";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.obj}
  {#each editor.fields as f}
    <div class={["line", { highlight: editor.field === f }]}>
      <div class="property">
        <button
          title={"Add keyframe: " + names[f]}
          disabled={editor.blocked(editor.obj)}
          onclick={() => editor.insert(f)}
          class={[
            "diamond",
            {
              lit: editor.tracks
                .get(f)
                ?.some((k) => Math.abs(editor.time - k.time) < 0.00001),
            },
          ]}
        >
          ◆
        </button>
        <button
          onclick={() => {
            editor.field = f;
            editor.clipId = "";
          }}
        >
          {names[f]}
        </button>
        <code>{+editor.value(f).toFixed(2)}</code>
      </div>
      <div class="lane">
        <button
          class="surface"
          aria-label={"Scrub " + names[f]}
          onpointerdown={(e) => {
            editor.field = f;
            editor.scrub(e);
          }}
          ondblclick={(e) => editor.insert(f, editor.atPointer(e))}
        ></button>
        {#each editor.tracks.get(f) ?? [] as k, j (k.id)}
          {#if j > 0}
            <button
              class="segment"
              title={"Incoming ease: " + k.ease}
              style:left={(100 * editor.tracks.get(f)![j - 1].time) /
                editor.span +
                "%"}
              style:width={(100 *
                (k.time - editor.tracks.get(f)![j - 1].time)) /
                editor.span +
                "%"}
              onclick={() => editor.focusKey(f, k)}
              ondblclick={(e) =>
                editor.insert(
                  f,
                  round(
                    editor.tracks.get(f)![j - 1].time +
                      ((k.time - editor.tracks.get(f)![j - 1].time) *
                        editor.atPointer(e)) /
                        editor.span,
                  ),
                )}
            >
              {k.ease === "none" ? "Linear" : k.ease}
            </button>
          {/if}
        {/each}
        <mark style:left={Math.min(1, editor.time / editor.span) * 100 + "%"}
        ></mark>
        {#each editor.tracks.get(f) ?? [] as k (k.id)}
          <button
            class={["keypoint", { picked: k.id === editor.clipId }]}
            style:left={(100 * k.time) / editor.span + "%"}
            title={names[f] + " · " + k.time + "s · " + k.value}
            aria-label={names[f] + " key " + k.time}
            onpointerdown={(e) => editor.slide(e, f, k)}
            onclick={(e) => {
              if (!e.detail) editor.focusKey(f, k);
            }}
          >
            ◆
          </button>
        {/each}
      </div>
    </div>
  {/each}
{/if}
