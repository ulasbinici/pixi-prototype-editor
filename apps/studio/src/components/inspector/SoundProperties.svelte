<script lang="ts">
  import { Accordion } from "@orbit/editor-ui";
  import { Trash2, Film } from "lucide-svelte";
  import { Volume2, VolumeX } from "lucide-svelte";
  import SoundFields from "$components/inspector/SoundFields.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

{#if editor.activeSound}
  <div class="panel soundInspector">
    <div class="identity">
      {#if editor.activeSound.muted}<VolumeX />{:else}<Volume2 />{/if}<strong>
        {editor.soundLabel(editor.activeSound)}
      </strong>
    </div>
    {#if (editor.s.audioClips?.length ?? 0) > 1}
      <label>
        Instance
        <select
          aria-label="Sound instance"
          value={editor.activeSound.id}
          onchange={(e) =>
            editor.selectSound(
              editor.s.audioClips![e.currentTarget.selectedIndex],
            )}
        >
          {#each editor.s.audioClips ?? [] as c, i (c.id)}
            <option value={c.id}>
              #{i + 1} · {editor.soundLabel(c)} · {c.start.toFixed(2)}s{c.muted
                ? " · Muted"
                : ""}
            </option>
          {/each}
        </select>
      </label>
    {/if}
    <Accordion title="Audio Source">
      <SoundFields
        assets={editor.s.sounds!}
        clip={editor.activeSound}
        change={editor.inspectSound}
      />
      <button
        class="add"
        onclick={() => {
          editor.tab = "Timeline";
          editor.seek(editor.activeSound!.start);
        }}
      >
        <Film />Show in Timeline
      </button>
      <button class="add" onclick={editor.remove}>
        <Trash2 />Delete clip
      </button>
    </Accordion>
  </div>
{/if}
