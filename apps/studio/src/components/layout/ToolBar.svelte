<script lang="ts">
  import {
    Waves,
    Sparkles,
    Grid2x2,
    Video,
    PenTool,
    FolderPlus,
    Scaling,
    Group,
    Ungroup,
    Crosshair,
    LetterText,
    Type,
    Shapes,
    Bone,
    MousePointer2,
    Hand,
    ImagePlus,
    Trash2,
    Copy,
    Move,
    RotateCcw,
  } from "lucide-svelte";
  import { shapes } from "@orbit/core";
  import { Volume2 } from "lucide-svelte";
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
</script>

<nav>
  <button
    title="Draw motion path"
    disabled={!editor.obj ||
      !!editor.obj.rope?.source ||
      editor.blocked(editor.obj)}
    class={{ active: editor.tool === "path" }}
    onclick={() => {
      editor.stop();
      editor.setTool("path");
    }}
  >
    <PenTool />
  </button>
  <button
    title="Select (V)"
    class={{ active: !editor.hand && editor.tool === "v" }}
    onclick={() => editor.setTool("v")}
  >
    <MousePointer2 />
  </button>
  <button
    title="Move (W)"
    class={{ active: !editor.hand && editor.tool === "w" }}
    onclick={() => editor.setTool("w")}
  >
    <Move />
  </button>
  <button
    title="Rotate (E)"
    class={{ active: !editor.hand && editor.tool === "e" }}
    onclick={() => editor.setTool("e")}
  >
    <RotateCcw />
  </button>
  <button
    title="Scale (R)"
    class={{ active: !editor.hand && editor.tool === "r" }}
    onclick={() => editor.setTool("r")}
  >
    <Scaling />
  </button><button
    title="Edit pivot (P)"
    class={{ active: !editor.hand && editor.tool === "p" }}
    onclick={() => editor.setTool("p")}
  >
    <Crosshair />
  </button>
  <button
    title="Pan"
    class={{ active: editor.hand }}
    onclick={() => (editor.hand = true)}
  >
    <Hand />
  </button>
  <hr />
  <button
    title="Add sound · select audio and optional sprite JSON"
    onclick={() => editor.files.click()}
  >
    <Volume2 />
  </button>
  <button
    title="Add Spine · select JSON or SKEL, atlas and textures"
    onclick={() => editor.files.click()}
  >
    <Bone />
  </button>
  <button title="Add sprite" onclick={() => editor.files.click()}>
    <ImagePlus />
  </button>
  <button
    title="Graphics"
    class={{ active: editor.shapeMenu || editor.tool === "draw" }}
    onclick={() => (editor.shapeMenu = !editor.shapeMenu)}
  >
    <Shapes />
  </button>
  {#if editor.shapeMenu}<div class="shapeMenu">
      {#each shapes as kind, j}<button
          onclick={() => {
            editor.shape = kind;
            editor.stop();
            editor.select();
            editor.setTool("draw");
            editor.shapeMenu = false;
          }}
        >
          {["▭", "▢", "○", "⬭", "⬡", "☆", "╱"][j]}
          {kind}
        </button>{/each}
    </div>{/if}
  <button
    title="Add Tilemap"
    onclick={() => {
      editor.stop();
      editor.tiles.creating = true;
    }}
  >
    <Grid2x2 />
  </button>
  <button
    title="Particles"
    aria-label="Particles"
    class={{ active: editor.panel === "Particles" }}
    onclick={() => {
      editor.stop();
      editor.panel = editor.panel === "Particles" ? undefined : "Particles";
    }}
  >
    <Sparkles />
  </button>
  <button title="Add Camera" onclick={editor.createCamera}><Video /></button>
  <button title="Add Mesh Rope" onclick={editor.addRope}><Waves /></button>
  <button title="Add text" onclick={() => editor.addText()}><Type /></button>
  <button title="Add bitmap text" onclick={editor.addBitmapText}>
    <LetterText />
  </button>
  <button title="New container" onclick={() => editor.createGroup(true)}>
    <FolderPlus />
  </button>
  <button
    title="Group (Ctrl+G)"
    disabled={!editor.obj}
    onclick={() => editor.createGroup()}
  >
    <Group />
  </button>
  <button
    title="Ungroup (Ctrl+Shift+G)"
    disabled={!editor.obj?.group}
    onclick={editor.dissolve}
  >
    <Ungroup />
  </button>
  <button title="Duplicate" disabled={!editor.obj} onclick={editor.duplicate}>
    <Copy />
  </button>
  <button
    title="Delete"
    disabled={!editor.activeSound &&
      (!editor.obj || editor.blocked(editor.obj))}
    onclick={editor.remove}
  >
    <Trash2 />
  </button>
</nav>
