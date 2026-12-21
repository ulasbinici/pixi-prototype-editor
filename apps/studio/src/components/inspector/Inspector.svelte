<script lang="ts">
  import { Type, Shapes, Film, Folder, SlidersHorizontal } from "lucide-svelte";
  import TextProperties from "$components/inspector/TextProperties.svelte";
  import GraphicsProperties from "$components/inspector/GraphicsProperties.svelte";
  import SpineProperties from "$components/inspector/SpineProperties.svelte";
  import SpriteProperties from "$components/inspector/SpriteProperties.svelte";
  import TransformProperties from "$components/inspector/TransformProperties.svelte";
  import AppearanceProperties from "$components/inspector/AppearanceProperties.svelte";
  import ComponentList from "$components/inspector/ComponentList.svelte";
  import SoundProperties from "$components/inspector/SoundProperties.svelte";
  import SceneProperties from "$components/inspector/SceneProperties.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { sources: imagesById } = editor.services.assets;
  const { thumbnail } = editor.services.atlas;
</script>

<aside class="right">
  <h3><SlidersHorizontal /> Inspector</h3>
  {#if editor.activeSound && !editor.audioDraft}
    <SoundProperties />
  {:else if editor.obj}
    <div class="panel">
      <div class="identity">
        {#if editor.obj.group}<Folder
          />{:else if editor.obj.text !== undefined}<Type
          />{:else if editor.obj.shape}<Shapes />{:else if editor.region}<canvas
            class="thumb"
            {@attach thumbnail(editor.obj.asset, editor.region)}
          ></canvas>{:else}<img
            src={imagesById.get(editor.obj.asset)}
            alt=""
          />{/if}<input
          aria-label="Object name"
          value={editor.obj.name}
          onchange={(e) => editor.edit({ name: e.currentTarget.value })}
        />
      </div>
      <fieldset disabled={editor.blocked(editor.obj)}>
        {#if editor.obj.text !== undefined}
          <TextProperties />
        {:else if editor.obj.shape}
          <GraphicsProperties />
        {:else if editor.sourceAsset?.spine && editor.obj.playback && editor.live}
          <SpineProperties />
        {:else if !editor.obj.group}
          <SpriteProperties />
        {/if}
        <TransformProperties />
        <AppearanceProperties />
        <ComponentList />
        <h4><Film /> Animation</h4>
        <button class="add" onclick={() => (editor.tab = "Timeline")}>
          <Film /> Open timeline
        </button>
      </fieldset>
    </div>
  {:else}
    <SceneProperties />
  {/if}
</aside>
