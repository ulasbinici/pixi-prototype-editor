import { build, runnerImport } from "vite";
import { readFile, mkdir, copyFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import ts from "typescript";

const root = import.meta.dirname;
const runner = process.argv[2] === "runner";
const project = resolve(root, runner ? "../../infinite-runner" : "..");
const script = runner ? "Runner.ts" : "Walker.ts";
const outDir = resolve(
  root,
  "../../../dist",
  runner ? "infinite-runner" : "platform-game",
);
const read = (path) => readFile(resolve(project, path), "utf8");
const {
  module: { loadFolderFiles },
} = await runnerImport("./packages/core/src/index.ts", { configFile: false });
await loadFolderFiles(
  (path) => readFile(resolve(project, path)),
  [],
  "demo.project.orbit",
);
const manifest = JSON.parse(await read("demo.project.orbit"));
const scene = JSON.parse(await read(manifest.scenes[0]));
const {
  module: { prepare },
} = await runnerImport("./apps/studio/src/scripting/bindings.ts", {
  configFile: false,
});
const {
  module: { inspectSDK },
} = await runnerImport("./packages/sdk/src/index.ts", { configFile: false });
const source = await read("scripts/" + script);
const bindings = await prepare(
  scene,
  { [script]: source },
  async (name, code) => {
    const ast = ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true);
    const plugin = inspectSDK(ts, ast);
    const emitted = ts.transpileModule(code, {
      fileName: name,
      reportDiagnostics: true,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    });
    return {
      plugin,
      js: emitted.outputText,
      errors: emitted.diagnostics.map((d) => d.messageText),
    };
  },
);
await build({
  configFile: false,
  root,
  base: "./",
  publicDir: false,
  plugins: [
    {
      name: "example-title",
      transformIndexHtml: (html) =>
        html
          .replace("Skybridge Creek", scene.name)
          .replace("Walker.ts", script)
          .replace("Walker script", script + " script"),
    },
  ],
  define: { __ORBIT_GAME__: JSON.stringify(bindings) },
  build: { outDir, emptyOutDir: true },
});
for (const path of ["demo.project.orbit", ...manifest.files]) {
  const file = resolve(outDir, "project", path);
  await mkdir(dirname(file), { recursive: true });
  await copyFile(resolve(project, path), file);
}
