<script lang="ts">
  import Modal from "../ui/Modal.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { defaults, inspectMedia } from "@orbit/project-builder";
  const editor = useEditor();
  const { close }: { close: () => void } = $props();
  let index = $state(editor.activeScene),
    settings = $state({ ...defaults }),
    error = $state(""),
    busy = $state(false);
  let report = $state<Awaited<ReturnType<typeof editor.buildWeb>>>();
  const scene = $derived(editor.workspaces[index].doc);
  const media = $derived(inspectMedia(scene));
  const size = (bytes: number) =>
    (bytes / 1024).toLocaleString("en", { maximumFractionDigits: 1 }) + " KiB";
  async function build() {
    if (report) {
      close();
      return;
    }
    busy = true;
    error = "";
    try {
      report = await editor.buildWeb(index, $state.snapshot(settings));
    } catch (e) {
      error = String(e);
    } finally {
      busy = false;
    }
  }
</script>

<Modal
  title={report ? "Build report" : "Web build settings"}
  action={report ? "Done" : "Build Web ZIP"}
  cancel={close}
  accept={build}
  {busy}
>
  {#snippet extra()}{#if !report}<button
        disabled={busy}
        onclick={() => editor.openPreview(index, $state.snapshot(settings))}
      >
        Preview ↗
      </button>{/if}{/snippet}
  {#if report}
    <strong>
      {size(report.bytes)} compressed · {report.files.length} files
    </strong>
    <p>Modules · {report.modules.join(", ") || "Base player"}</p>
    <div class="report">
      {#each report.files as file}<div>
          <span>{file.name}</span><code>{size(file.size)}</code>
        </div>{/each}
    </div>
  {:else}
    <fieldset disabled={busy}>
      <label>
        Scene<select bind:value={index}>
          {#each editor.workspaces as ws, i}<option value={i}>
              {ws.doc.name}
            </option>{/each}
        </select>
      </label>
      <label>
        Title<input placeholder={scene.name} bind:value={settings.title} />
      </label>
      <label>
        Loading text<input
          placeholder="Loading scene…"
          bind:value={settings.splash}
        />
      </label>
      <label>
        Canvas<select bind:value={settings.resolution}>
          {#each [0.5, 1, 2] as factor}<option value={factor}>
              {Math.round(scene.width * factor)} × {Math.round(
                scene.height * factor,
              )}
            </option>{/each}
        </select>
      </label>
      <label>
        Display<select bind:value={settings.scale}>
          <option value="contain">Fit · show all</option><option value="cover">
            Fill · crop edges
          </option>
        </select>
      </label>
      <label>
        Trim unused<input
          type="checkbox"
          disabled={media.scripted}
          bind:checked={settings.trim}
        />
      </label>
      <small>
        {media.scripted
          ? "Keeping all assets for script references."
          : media.unused.length + " unreferenced visual assets"}
      </small>
      {#if media.unused.length}<small>
          {media.unused.map((a) => a.name).join(", ")}
        </small>{/if}
      <small>
        Exports only the selected scene. Serve the extracted folder over HTTP.
      </small>
    </fieldset>
    {#if error}<p role="alert">{error}</p>{/if}
  {/if}
</Modal>

<style>
  fieldset {
    display: grid;
    gap: 12px;
    border: 0;
    margin: 0;
    padding: 0;
    min-width: 0;
  }
  label {
    display: grid;
    grid-template-columns: 32% minmax(0, 1fr);
    align-items: center;
  }
  input[type="checkbox"] {
    justify-self: start;
    width: 16px;
  }
  small {
    color: var(--dim);
    overflow-wrap: anywhere;
  }
  .report {
    max-height: 38vh;
    overflow: auto;
  }
  .report div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 5px 0;
  }
  span {
    overflow-wrap: anywhere;
  }
  code {
    white-space: nowrap;
  }
  p[role="alert"] {
    color: #ff8993;
  }
</style>
