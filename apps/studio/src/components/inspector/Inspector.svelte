<script lang="ts">
 import AssetInspector from "./AssetInspector.svelte";
  import MultiEdit from "./MultiEdit.svelte";
  import { cameraOf } from "@orbit/core";
  import TileProperties from "../tiles/TileProperties.svelte";
  import CameraProperties from "./CameraProperties.svelte";
  import RopeProperties from "./RopeProperties.svelte";
  import PathProperties from "./PathProperties.svelte";
  import { Accordion } from "$components/ui";
  import {
    Waves,
    Type,
    Shapes,
    Film,
    Folder,
    Camera,
    SlidersHorizontal,
  } from "lucide-svelte";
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
  {#if editor.resource && !editor.preview}<AssetInspector/>{/if}
  {#if editor.activeSound && !editor.audioDraft}
    <SoundProperties />
  {:else if editor.obj}
    <div class="panel">
      {#if editor.chosen.length > 1}<MultiEdit />{/if}
      <div class="identity">
        {#if cameraOf(editor.obj)}<Camera />{:else if editor.obj.rope}<Waves
          />{:else if editor.obj.group}<Folder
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
        {#if editor.obj.prefab}
          {@const prefab = editor.s.prefabs?.find(
            (p) => p.id === editor.obj?.prefab?.id,
          )}
          <Accordion
            title={"Prefab · " + prefab?.items.find((n) => !n.parent)?.name}
          >
            <div class="prefabActions">
              <button
                title="Update this node across instances, keeping overrides"
                onclick={() => editor.prefabAction("apply")}
              >
                Apply
              </button>
              <button
                title="Restore this node from its template"
                onclick={() => editor.prefabAction("revert")}
              >
                Revert
              </button>
              <button
                title="Disconnect the whole instance"
                onclick={() => editor.prefabAction("unpack")}
              >
                Unpack
              </button>
            </div>
          </Accordion>
        {/if}
        {#if editor.obj.tilemap}<TileProperties
          />{:else if editor.obj.text !== undefined}
          <Accordion title={editor.obj.bitmap ? "Bitmap Text" : "Text"}>
            <TextProperties />
          </Accordion>
        {:else if editor.obj.rope}<Accordion title="Mesh Rope">
            <RopeProperties />
          </Accordion>
        {:else if editor.obj.shape}
          <Accordion title={editor.obj.shape}><GraphicsProperties /></Accordion>
        {:else if editor.sourceAsset?.spine && editor.obj.playback && editor.live}
          <Accordion title="Spine · 4.2"><SpineProperties /></Accordion>
        {:else if !editor.obj.group}
          <Accordion title="Sprite"><SpriteProperties /></Accordion>
        {/if}
        {#if editor.obj.motion && !editor.obj.rope?.source}<Accordion
            title="Motion Path"
          >
            <PathProperties />
          </Accordion>{/if}
        {#if !editor.obj.rope?.source && editor.s.items.some((n) => n.motion && n.id !== editor.obj?.id)}
          <select
            aria-label="Copy motion path"
            value=""
            onchange={(e) => {
              const motion = editor.s.items.find(
                (n) => n.id === e.currentTarget.value,
              )?.motion;
              if (motion) editor.edit({ motion: structuredClone(motion) });
              e.currentTarget.value = "";
            }}
          >
            <option value="">Copy motion path from…</option>
            {#each editor.s.items as n}{#if n.motion && n.id !== editor.obj.id}<option
                  value={n.id}
                >
                  {n.name}
                </option>{/if}{/each}
          </select>
        {/if}
        {#if cameraOf(editor.obj, true)}<CameraProperties />{/if}
        <Accordion title="Transform"><TransformProperties /></Accordion>
        <Accordion title="Appearance"><AppearanceProperties /></Accordion>
        <Accordion title="Components"><ComponentList /></Accordion>
        <Accordion title="Animation">
          <button class="add" onclick={() => (editor.tab = "Timeline")}>
            <Film /> Open timeline
          </button>
        </Accordion>
      </fieldset>
    </div>
  {:else}
    <SceneProperties />
  {/if}
</aside>

<style>
  .prefabActions {
    display: flex;
    gap: 5px;
  }
  .prefabActions button {
    flex: 1;
    background: #303640;
    border-radius: 4px;
    padding: 6px;
  }
  .prefabActions button:hover {
    color: #65e6c1;
    background: #253d40;
  }
</style>
