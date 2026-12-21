<script lang="ts">
  import { assetManifest } from "@orbit/core";
  import { useEditor } from "$editor/EditorContext.svelte";
  import { assetUsers, selectedResource } from "$editor/AssetRemoval";
  const editor = useEditor();
  let { reveal }: { reveal: (id: string) => void } = $props();
  let search = $state("");
  const entries = $derived(assetManifest(editor.s));
  const visible = $derived(
    entries.filter((a) =>
      [a.alias, a.name, a.type, ...a.paths]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    ),
  );
</script>

<section>
  <div class="search">
    <input
      type="search"
      placeholder="Filter by alias, type or path"
      aria-label="Filter manifest"
      bind:value={search}
    /><small>
      {visible.length} / {entries.length} resources · {editor.s.name}
    </small>
  </div>
  <table>
    <thead>
      <tr>
        <th>Asset</th><th>Type</th><th>Alias</th><th>Project files</th><th>
          Used by
        </th>
      </tr>
    </thead>
    <tbody>
      {#each visible as a (a.id)}
        <tr>
          <td>
            <button title="Show in Assets" onclick={() => reveal(a.id)}>
              {a.name}
            </button>
          </td><td>{a.type}</td>
          <td>
            <input
              aria-label={"Alias for " + a.name}
              value={a.alias}
              onchange={(e) => {
                const input = e.currentTarget;
                editor.renameAsset(a.id, input.value);
                input.value = assetManifest(editor.s).find(
                  (row) => row.id === a.id,
                )!.alias;
              }}
            />
          </td>
          <td>
            {#each a.paths as path}<code>{path}</code>{/each}
          </td>
          <td>
            {assetUsers(editor.s, selectedResource(editor.s, a.id)!).join(
              ", ",
            ) || "Unused"}
          </td>
        </tr>
      {:else}<tr><td colspan="5">No matching resources</td></tr>{/each}
    </tbody>
  </table>
</section>

<style>
  section {
    overflow: auto;
    min-height: 0;
    height: 100%;
    padding: 0 14px;
  }
  .search {
    position: sticky;
    top: 0;
    background: #1c1f26;
    display: flex;
    gap: 14px;
    align-items: center;
    padding: 8px 0;
  }
  .search input {
    width: 235px;
  }
  table {
    width: 100%;
    text-align: left;
    border-collapse: collapse;
    font-size: 12px;
  }
  th,
  td {
    padding: 6px 9px;
    border-bottom: 1px solid #343946;
  }
  th,
  small {
    color: #9eafc6;
  }
  td input {
    width: 150px;
  }
  code {
    display: block;
    color: #bad0ec;
    overflow-wrap: anywhere;
  }
  button {
    color: #65e6c1;
  }
</style>
