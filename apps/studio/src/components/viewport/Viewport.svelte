<script lang="ts">
  import EmitterMarker from "./EmitterMarker.svelte";
  import { nativeProps } from "@orbit/core";
  import { poseAt } from "$editor/keyframes";
  import { cameraOf } from "@orbit/core";
  import TileOverlay from "../tiles/TileOverlay.svelte";
  import CameraFrame from "./CameraFrame.svelte";
  import PathToolbar from "./PathToolbar.svelte";
  import PathOverlay from "./PathOverlay.svelte";
  import ScriptEditor from "$components/scripts/ScriptEditor.svelte";
  import ViewportToolbar from "$components/viewport/ViewportToolbar.svelte";
  import SoundOverlay from "$components/viewport/SoundOverlay.svelte";
  import TransformGizmos from "$components/viewport/TransformGizmos.svelte";
  import TextOverlay from "$components/viewport/TextOverlay.svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  import DesignSurface from "./DesignSurface.svelte";
  const b = $derived(editor.marquee.box);
  const particleScene = $derived(
    !editor.playing &&
      (editor.panel === "Particles" ||
        editor.s.items.some((i) => nativeProps(i, "orbit.particles")))
      ? poseAt(editor.s, editor.time)
      : editor.cameraScene,
  );
  const painting = $derived(
    editor.panel === "Tiles" &&
      editor.obj?.tilemap &&
      editor.obj.visible &&
      !editor.blocked(editor.obj) &&
      !editor.preview &&
      !editor.hand &&
      editor.tool === "v",
  );
</script>

<section>
  <ViewportToolbar />
  <div
    inert={editor.editingScript}
    style:visibility={editor.editingScript ? "hidden" : "visible"}
    role="application"
    class={["viewport", { hand: editor.hand, drawing: editor.tool === "draw" }]}
    bind:clientWidth={editor.vw}
    bind:clientHeight={editor.vh}
    onpointerdown={(e) => {
      editor.pointer(e);
    }}
    onpointermove={(e) => {
      if (editor.run && editor.playing) editor.hover(editor.scriptHit(e));
    }}
    onpointerleave={() => editor.hover("")}
    ondblclick={editor.startWriting}
    onwheel={editor.zoomAt}
    ondrop={(e) => editor.drop(e, true)}
    ondragover={(e) => e.preventDefault()}
  >
    <div
      class="stage"
      style:background-color={editor.s.background}
      bind:this={editor.stage}
      style:width={editor.s.width * editor.z + "px"}
      style:height={editor.s.height * editor.z + "px"}
      style:transform={"translate(" + editor.px + "px," + editor.py + "px)"}
    >
      <div
        class="host"
        bind:this={editor.host}
        style:left={-editor.frame.x + "px"}
        style:top={-editor.frame.y + "px"}
        style:width={editor.frame.clip ? "100%" : editor.frame.width + "px"}
        style:height={editor.frame.clip ? "100%" : editor.frame.height + "px"}
      ></div>
      {#if !editor.frame.clip && editor.preferences.prefs.bounds}<div
          class="boundary"
        ></div>{/if}
      {#if b}<div
          class="marquee"
          style:left={b.left + "px"}
          style:top={b.top + "px"}
          style:width={b.width + "px"}
          style:height={b.height + "px"}
        ></div>{/if}
      {#if !editor.frame.clip}<DesignSurface painting={!!painting} />{/if}
      {#if editor.preferences.prefs.gizmos && editor.preferences.prefs.cameras && (!editor.preview || editor.timelineEdit) && !editor.hand && editor.tool !== "path"}{#each editor.cameraScene.items.filter((i) => cameraOf(i) && i.visible) as item (item.id)}<CameraFrame
            {item}
          />{/each}{/if}
      {#if editor.preferences.prefs.gizmos && editor.preferences.prefs.emitters && !editor.playing && (!editor.preview || editor.timelineEdit || editor.panel === "Particles") && !editor.hand && editor.tool === "v" && !painting}
        {#each particleScene.items.filter((i) => i.visible && nativeProps(i, "orbit.particles")) as item (item.id)}
          <EmitterMarker {item} scene={particleScene} />
        {/each}{/if}{#if editor.preferences.prefs.gizmos && editor.preferences.prefs.sounds}<SoundOverlay
        />{/if}
      {#if painting}{#key editor.obj?.id}<TileOverlay
          />{/key}{:else if editor.tool === "path" && editor.obj && !editor.preview && !editor.hand && !editor.blocked(editor.obj)}<PathOverlay
        />{:else if !cameraOf(editor.obj) || !editor.obj?.group}<TransformGizmos
        />{/if}
      <TextOverlay />
      {#if !editor.s.items.length && !editor.s.audioClips?.length && editor.ready}<div
          class="empty"
        >
          Drop images or Spine files here
        </div>{/if}
    </div>
    {#if editor.tool === "path" && editor.obj && !editor.preview && !editor.hand && !editor.blocked(editor.obj)}<PathToolbar
      />{/if}
    {#if editor.tool === "draw"}<div class="notice">
        {editor.shape} · Drag to draw · Esc to cancel
      </div>{:else if editor.tool === "path" && !editor.preview}<div
        class="notice"
      >
        Click to add · Shift-drag for curves · Alt-click to remove · Esc to
        finish
      </div>{:else if editor.message}<div class="notice">
        {editor.message}
      </div>{/if}
  </div>
  {#if editor.editingScript}<ScriptEditor />{/if}
</section>

<style>
  .boundary {
    position: absolute;
    inset: 0;
    outline: 1px solid #c6d4ed99;
    box-shadow: 0 0 0 2px #10151d66;
    pointer-events: none;
  }
  .marquee {
    position: absolute;
    border: 1px solid #69e1ca;
    background: #49dec527;
    z-index: 12;
    pointer-events: none;
  }
  section {
    position: relative;
    min-width: 0;
  }
</style>
