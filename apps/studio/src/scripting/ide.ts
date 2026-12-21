import * as monaco from "monaco-editor/esm/vs/editor/editor.api";
import "monaco-editor/esm/vs/editor/editor.all.js";
import "monaco-editor/esm/vs/language/typescript/monaco.contribution.js";
import "monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker.js?worker";
import TSWorker from "./types.worker.js?worker";
import api from "./orbit.d.ts?raw";
import sdk from "@orbit/sdk/api?raw";
import type { Plugin } from "./model";

self.MonacoEnvironment = {
  getWorker: (_, label) =>
    label === "typescript" ? new TSWorker() : new EditorWorker(),
};
const ts = monaco.languages.typescript;
ts.typescriptDefaults.setCompilerOptions({
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.CommonJS,
  strict: true,
  experimentalDecorators: true,
  useDefineForClassFields: false,
  skipLibCheck: true,
});
ts.typescriptDefaults.addExtraLib(api + "\n" + sdk, "file:///orbit.d.ts");
function modelFor(name: string, code: string) {
  const uri = monaco.Uri.parse("file:///scripts/" + name);
  const model =
    monaco.editor.getModel(uri) ??
    monaco.editor.createModel(code, "typescript", uri);
  if (model.getValue() !== code) model.setValue(code);
  return model;
}
export function resetModels() {
  for (const m of monaco.editor.getModels())
    if (m.uri.path.startsWith("/scripts/")) m.dispose();
}
const views = new WeakMap<
  monaco.editor.ITextModel,
  monaco.editor.ICodeEditorViewState
>();
export function mount(
  host: HTMLElement,
  name: string,
  code: string,
  change: (code: string) => void,
) {
  const model = modelFor(name, code);
  const editor = monaco.editor.create(host, {
    model,
    theme: "vs-dark",
    automaticLayout: true,
    minimap: { enabled: false },
    fontSize: 14,
    lineHeight: 21,
    padding: { top: 10, bottom: 10 },
    lineNumbersMinChars: 3,
    scrollBeyondLastLine: false,
    tabSize: 2,
    folding: true,
  });
  const view = views.get(model);
  if (view) editor.restoreViewState(view);
  const listener = model.onDidChangeContent(() => change(model.getValue()));
  return () => {
    const view = editor.saveViewState();
    if (view) views.set(model, view);
    listener.dispose();
    editor.dispose();
  };
}
export async function inspect(name: string, code: string) {
  const model = modelFor(name, code);
  // The first model activates Monaco's TypeScript contribution asynchronously.
  const getWorker = await ts.getTypeScriptWorker().catch(async (error) => {
    if (error !== "TypeScript not registered!") throw error;
    await new Promise((resolve) => setTimeout(resolve, 0));
    return ts.getTypeScriptWorker();
  });
  const worker = await getWorker(model.uri);
  const file = model.uri.toString();
  const plugin = await (
    worker as typeof worker & {
      inspectorFields(file: string): Promise<Plugin>;
    }
  ).inspectorFields(file);
  const diagnostics = [
    ...(await worker.getSyntacticDiagnostics(file)),
    ...(await worker.getSemanticDiagnostics(file)),
  ];
  const errors = diagnostics.map(
    (d) =>
      name +
      ":" +
      model.getPositionAt(d.start ?? 0).lineNumber +
      " " +
      (typeof d.messageText === "string"
        ? d.messageText
        : d.messageText.messageText),
  );
  if (plugin.error) errors.push(name + " " + plugin.error);
  const js = errors.length
    ? ""
    : (await worker.getEmitOutput(file)).outputFiles[0]?.text;
  return { plugin, errors, js };
}
