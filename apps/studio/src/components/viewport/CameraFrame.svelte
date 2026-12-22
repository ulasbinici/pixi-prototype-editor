<script lang="ts">
  import { cameraPose } from "@orbit/core";
  import { world } from "$editor/scene";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const scene = $derived(editor.cameraScene);
  const pose = $derived(
    cameraPose(
      scene,
      scene.camera?.target ? world(scene, scene.camera.target) : undefined,
    ),
  );
  const scale = $derived(editor.z / pose.zoom);
</script>

<div
  class="cameraFrame"
  aria-hidden="true"
  style:left={-pose.x * scale + "px"}
  style:top={-pose.y * scale + "px"}
  style:width={scene.width * scale + "px"}
  style:height={scene.height * scale + "px"}
>
  <span>Camera · {pose.zoom}×</span>
</div>

<style>
  .cameraFrame {
    position: absolute;
    box-sizing: border-box;
    border: 1px dashed #ffce70;
    pointer-events: none;
    color: #ffce70;
  }
  span {
    position: absolute;
    top: 4px;
    left: 4px;
    font: 11px monospace;
    padding: 3px 6px;
    background: #141822df;
    border-radius: 3px;
  }
</style>
