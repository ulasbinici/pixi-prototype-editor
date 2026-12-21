import { inspectSDK } from "@orbit/sdk";
import {
  TypeScriptWorker,
  initialize,
  ts as services,
} from "monaco-editor/esm/vs/language/typescript/ts.worker.js";
const ts = services.typescript;

// Use the same compiler and source snapshot as IntelliSense.
class OrbitWorker extends TypeScriptWorker {
  async inspectorFields(file) {
    const snapshot = this.getScriptSnapshot(file);
    const source = ts.createSourceFile(
      file,
      snapshot.getText(0, snapshot.getLength()),
      ts.ScriptTarget.Latest,
      true,
    );
    try {
      const plugin = inspectSDK(ts, source);
      if (plugin) return plugin;
    } catch (error) {
      return { name: "", components: [], error: String(error) };
    }
    const fields = [];
    let found = false;
    for (const node of source.statements) {
      if (
        !ts.isClassDeclaration(node) ||
        !node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)
      )
        continue;
      found = true;
      for (const member of node.members) {
        if (!ts.isPropertyDeclaration(member) || !ts.isIdentifier(member.name))
          continue;
        for (const decorator of ts.getDecorators(member) ?? []) {
          const call = decorator.expression;
          if (
            !ts.isCallExpression(call) ||
            call.expression.getText() !== "property"
          )
            continue;
          const kind = call.arguments[0]?.getText();
          if (
            !["String", "Number", "Boolean", "Spine", "AudioClip"].includes(
              kind,
            )
          )
            continue;
          const init = member.initializer;
          const value =
            kind === "Number"
              ? Number(init?.getText()) || 0
              : kind === "Boolean"
                ? init?.kind === ts.SyntaxKind.TrueKeyword
                : init && ts.isStringLiteralLike(init)
                  ? init.text
                  : "";
          fields.push({ name: member.name.text, kind, value });
        }
      }
    }
    if (!found)
      return {
        name: "",
        components: [],
        error: "Export a component or plugin as default",
      };
    return {
      name: "",
      components: [
        {
          name: file.split("/").pop().replace(/\.ts$/, ""),
          legacy: true,
          category: "Scripts",
          actions: [],
          fields,
        },
      ],
    };
  }
}
self.onmessage = () => initialize((ctx, data) => new OrbitWorker(ctx, data));
