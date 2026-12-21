<script lang="ts">
  import { curve, eases, names } from "../../keyframes";
  import { Trash2, Move } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.obj}<div class="keypanel">
    {#if editor.current}
      <div class="keytitle">
        ◆ {names[editor.field]} <b></b><button
          title="Delete keyframe"
          disabled={editor.blocked(editor.obj)}
          onclick={editor.deleteKey}
        >
          <Trash2 />
        </button>
      </div>
      <fieldset disabled={editor.blocked(editor.obj)}>
        <div class="pair">
          <label>
            Time (s)<input
              aria-label="Key time"
              type="number"
              min="0"
              step=".01"
              disabled={editor.current.time === 0}
              value={editor.current.time}
              onchange={(e) =>
                editor.modify({
                  time: e.currentTarget.valueAsNumber,
                })}
            />
          </label>
          <label>
            Value<input
              aria-label="Key value"
              type="number"
              step="any"
              value={editor.current.value}
              onchange={(e) =>
                editor.modify({
                  value: e.currentTarget.valueAsNumber,
                })}
            />
          </label>
        </div>
        {#if editor.current.time > 0}
          <label>
            Ease in<select
              aria-label="Incoming ease"
              value={editor.current.ease}
              onchange={(e) => editor.modify({ ease: e.currentTarget.value })}
            >
              {#each [...new Set( [...eases, editor.current.ease] )] as ease}<option
                  value={ease}
                >
                  {ease === "none" ? "Linear" : ease}
                </option>{/each}
            </select>
          </label>
          <svg class="curve" viewBox="0 0 140 56" aria-label="Ease preview">
            <path
              d="M0 48 L140 10"
              stroke="#475065"
              stroke-dasharray="3 3"
            /><polyline
              points={curve(editor.current.ease)}
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            />
          </svg>
        {:else}<small>
            Starting value · select the next key to edit easing.
          </small>{/if}
      </fieldset>
    {:else}
      <div class="keytitle">◆ {names[editor.field]}</div>
      <p>
        Move the playhead and add a key. Select a diamond to edit its value and
        easing.
      </p>
      <button
        class="add"
        disabled={editor.blocked(editor.obj)}
        onclick={() => editor.insert(editor.field)}
      >
        + Key at {editor.time.toFixed(2)}s
      </button>
    {/if}
  </div>{/if}
