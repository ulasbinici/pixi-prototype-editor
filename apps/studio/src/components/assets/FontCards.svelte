<script lang="ts">
  import AssetBadge from "$components/assets/AssetBadge.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { fontPreview } = editor.services.assets;
  let { match }: { match: (kind: string, name: string) => boolean } = $props();
</script>

{#each (editor.s.fonts ?? []).filter((x) => match("Fonts", x.name)) as font}
  <button
    class="fontTile"
    aria-pressed={editor.pickedAsset === font.id}
    title={(font.page
      ? "Double-click to open bitmap font "
      : "Drag text with ") + font.name}
    draggable="true"
    ondragstart={(e) => e.dataTransfer?.setData("orbit-font", font.id)}
    onclick={() => (editor.pickedAsset = font.id)}
    ondblclick={() => {
      if (font.page) editor.browseSheet(font.id);
    }}
    onkeydown={(e) => {
      if (e.key === "Enter" && font.page) {
        e.preventDefault();
        editor.browseSheet(font.id);
      }
    }}
  >
    <div class="frameBox">
      {#if font.page}<canvas class="thumb" {@attach fontPreview(font)}
        ></canvas>{:else}<strong style:font-family={font.id}> Aa </strong>{/if}
    </div>
    <AssetBadge kind={"font"} /><span>
      {font.name}
    </span>
  </button>
{/each}
