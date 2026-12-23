<script lang="ts">
  import { assetManifest, directory, filename } from "@orbit/core";
  import { assetUsers } from "$editor/AssetRemoval";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const item = $derived(editor.resource);
  const meta = $derived(assetManifest(editor.s).find((a) => a.id === item?.id));
  const image = $derived(editor.s.assets.find((a) => a.id === item?.id));
  const texture = $derived(
    image && editor.services.assets.images.get(image.id),
  );
  const audio = $derived(editor.s.sounds?.find((a) => a.id === item?.id));
  const prefab = $derived(editor.s.prefabs?.find((a) => a.id === item?.id));
  const paths = $derived(
    image?.spine
      ? Object.keys(editor.services.assets.rigFiles.get(image.id) ?? {}).map(
          (p) => directory(image!.path) + "/" + filename(p),
        )
      : (meta?.paths ?? []),
  );
  const users = $derived(
    item
      ? prefab
        ? editor.s.items
            .filter((i) => i.prefab?.id === prefab.id)
            .map((i) => i.name)
        : assetUsers(editor.s, item)
      : [],
  );
</script>

{#if item}
  <section aria-label="Asset details">
    <header>
      <strong>{item.name}</strong><button
        title="Close asset details"
        onclick={() => (editor.pickedAsset = "")}
      >
        ×
      </button>
    </header>
    <dl>
      <dt>Type</dt>
      <dd>{meta?.type ?? "Prefab"}</dd>
      <dt>ID</dt>
      <dd>{editor.services.project.projectId(item.id)}</dd>
      {#if meta}<dt>Alias</dt>
        <dd>
          <input
            aria-label="Asset alias"
            value={meta.alias}
            onchange={(e) => {
              if (meta) editor.renameAsset(meta.id, e.currentTarget.value);
            }}
          />
        </dd>{/if}
      {#if texture}<dt>Size</dt>
        <dd>{texture.naturalWidth} × {texture.naturalHeight}</dd>{/if}
      {#if image?.frames}<dt>Frames</dt>
        <dd>{image.frames.length}</dd>{/if}
      {#if audio}<dt>Audio</dt>
        <dd>
          {audio.duration.toFixed(2)} s · {audio.regions.length} cues
        </dd>{/if}
      {#if prefab}<dt>Folder</dt>
        <dd>{prefab.folder ?? "prefabs"}</dd>{/if}
    </dl>
    {#each paths as path}<code>{path}</code>{/each}
    <details open>
      <summary>Used in {editor.s.name} · {users.length}</summary>
      {#each users as name}<div>{name}</div>{:else}<small>
          Unused in this scene
        </small>{/each}
    </details>
  </section>
{/if}

<style>
  section {
    padding: 10px 14px;
    font-size: 12px;
    overflow: auto;
    max-height: 42%;
    flex: none;
    border-bottom: 1px solid var(--line);
    overflow-wrap: anywhere;
  }
  header {
    background: transparent;
    padding: 0;
    height: auto;
    justify-content: space-between;
  }
  strong {
    font-size: 14px;
    letter-spacing: 0;
    color: var(--mint);
  }
  dl {
    display: grid;
    grid-template-columns: 28% minmax(0, 1fr);
    gap: 6px;
  }
  dt,
  small {
    color: var(--dim);
  }
  dd {
    margin: 0;
    user-select: text;
  }
  input {
    width: 100%;
  }
  code {
    display: block;
    user-select: text;
    padding: 3px 0;
  }
  details {
    margin-top: 8px;
  }
  summary {
    cursor: pointer;
    color: var(--mint);
  }
  details div {
    padding: 3px 10px;
  }
</style>
