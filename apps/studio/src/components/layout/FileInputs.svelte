<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  const editor = useEditor();
  const { openProject } = editor.services.project;
</script>

<input
  hidden
  type="file"
  accept=".zip"
  bind:this={editor.project}
  onchange={async (e) => {
    const f = e.currentTarget.files?.[0];
    editor.project.value = "";
    if (f) await editor.replaceProject(f.name, () => openProject(f));
  }}
/>
<input
  type="file"
  hidden
  webkitdirectory
  bind:this={editor.folderInput}
  onchange={(e) => {
    void editor.importDirectory(Array.from(e.currentTarget.files ?? []));
    editor.folderInput.value = "";
  }}
/>
<input
  hidden
  type="file"
  multiple
  accept=".mp3,.wav,.ogg,.m4a,.aac,.webm,.flac,image/png,image/webp,.atlas,.skel,.json,.ttf,.otf,.woff,.woff2,.fnt"
  bind:this={editor.files}
  onchange={(e) => {
    editor.importImages(
      [...(e.currentTarget.files ?? [])],
      editor.s.width / 2,
      editor.s.height / 2,
    );
    editor.files.value = "";
  }}
/>
