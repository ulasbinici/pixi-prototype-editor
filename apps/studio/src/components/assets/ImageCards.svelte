<script lang="ts">
  import AssetBadge from "$components/assets/AssetBadge.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { sources: imagesById } = editor.services.assets;
  let {
    match,
  }: { match: (kind: string, name: string, id: string) => boolean } = $props();
</script>

{#each (editor.s.assets ?? []).filter( (x) => match(x.spine ? "Spine" : x.frames ? "Sheets" : "Images", x.name, x.id) ) as a}
  {#if a.frames}
    <button
      class="atlasTile"
      draggable="true"
      title={"Double-click to open atlas " + a.name}
      data-file={a.id}
      aria-pressed={editor.pickedAsset === a.id}
      onclick={() => (editor.pickedAsset = a.id)}
      ondblclick={() => editor.browseSheet(a.id)}
      onkeydown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          editor.browseSheet(a.id);
        }
      }}
    >
      <img draggable="false" src={imagesById.get(a.id)} alt="" /><small>
        ▦ {a.frames.length}
      </small><AssetBadge kind={"sheet"} /><span>{a.name}</span>
    </button>
  {:else}
    <button
      data-file={a.id}
      aria-pressed={editor.pickedAsset === a.id}
      title={"Drag onto scene · " + a.name}
      draggable="true"
      ondragstart={(e) => e.dataTransfer?.setData("asset", a.id)}
      onclick={() => (editor.pickedAsset = a.id)}
    >
      <img draggable="false" src={imagesById.get(a.id)} alt="" /><AssetBadge
        kind={a.spine ? "spine" : "image"}
      /><span>
        {a.name}
      </span>
    </button>
  {/if}{/each}
