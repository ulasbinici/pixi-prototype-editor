<script lang="ts">
  import { useEditor } from "$editor/EditorContext.svelte";
  import { FileCode2 } from "lucide-svelte";
  const editor = useEditor();
  let host: HTMLDivElement;
  $effect(() => {
    const file = editor.scriptFile;
    if (!file || !host) return;
    let disposed = false,
      release: (() => void) | undefined,
      timer: ReturnType<typeof setTimeout>;
    let revision = 0;
    editor.scriptStatus = "Loading TypeScript…";
    import("../../scripting/ide")
      .then((ide) => {
        if (disposed) return;
        async function analyze(code: string) {
          const version = ++revision;
          const result = await ide.inspect(file, code);
          if (disposed || version !== revision) return;
          editor.storeFields(file, result.plugin);
          editor.scriptStatus =
            result.errors.join("\n") || "TypeScript · No errors";
        }
        release = ide.mount(host, file, editor.sources[file], (code) => {
          editor.changeScript(file, code);
          clearTimeout(timer);
          revision++;
          editor.scriptStatus = "Checking…";
          timer = setTimeout(
            () => analyze(code).catch((e) => (editor.scriptStatus = String(e))),
            350,
          );
        });
        return analyze(editor.sources[file]);
      })
      .catch((e) => (editor.scriptStatus = String(e)));
    return () => {
      disposed = true;
      clearTimeout(timer);
      release?.();
    };
  });
</script>

<div class="source" bind:this={host} inert={editor.compiling}>
  {#if !editor.scriptFile}
    <div class="blank">
      <FileCode2 size={32} />
      <p>Create a TypeScript file in Scripts to start editing.</p>
    </div>
  {/if}
</div>

<style>
  .source {
    position: absolute;
    inset: 41px 0 0;
    overflow: hidden;
    background: #1e1e1e;
    min-width: 0;
  }
  .blank {
    height: 100%;
    display: grid;
    place-content: center;
    justify-items: center;
    color: var(--dim);
  }
</style>
