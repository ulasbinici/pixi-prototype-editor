import { catalog, parseModules, type Files } from "@orbit/core";
import { strToU8, zipSync } from "fflate";
import { saveBlob } from "./files";
const sources = import.meta.glob<string>(
  "../../../../../packages/{core,runtime}/src/**/*.ts",
  { query: "?raw", import: "default", eager: true },
);
const main = `import { Application } from "pixi.js"
import { loadProjectScene } from "../orbit/runtime/src/player/project"

const view = await loadProjectScene(import.meta.env.BASE_URL + "project/demo.project.orbit")
const { width, height, background } = view.scene
const app = new Application()
await app.init({ width, height, background })
app.stage.addChild(view.container)
document.body.prepend(app.canvas)
const play = document.querySelector("button")!
play.disabled = false
play.onclick = () => { view.stop(); void view.play() }
`;
export function exportDeveloper(files: Files) {
  const decode = (name: string) =>
    JSON.parse(new TextDecoder().decode(files[name]));
  const manifest = decode("demo.project.orbit");
  const modules = parseModules(manifest.modules);
  const pkg = decode("package.json");
  const out: Files = {};
  function write(path: string, value: string) {
    out[path] = strToU8(value);
  }
  function json(path: string, value: unknown) {
    write(path, JSON.stringify(value, null, 2) + "\n");
  }
  for (const [path, data] of Object.entries(sources))
    write("orbit/" + path.split("packages/")[1], data);
  write(
    "orbit/runtime/src/providers.ts",
    [
      'import type { RuntimePlugins } from "./plugins"',
      "export function providers(registry: RuntimePlugins) {",
      ...modules.map(
        (id) =>
          '  registry.use({ id: "' +
          id +
          '", load: () => import("' +
          catalog[id].package +
          '") })',
      ),
      "}",
    ].join("\n"),
  );
  for (const [path, data] of Object.entries(files))
    if (path !== "package.json") out["public/project/" + path] = data;
  manifest.files = manifest.files.filter((p: string) => p !== "package.json");
  json("public/project/demo.project.orbit", manifest);
  json("package.json", {
    private: true,
    type: "module",
    ...pkg,
    scripts: { dev: "vite", build: "vite build", ...pkg.scripts },
    devDependencies: { vite: "^8.4.5", ...pkg.devDependencies },
  });
  write(
    "vite.config.mjs",
    `import { fileURLToPath } from "node:url"
export default { base: "./", build: { target: "esnext" }, resolve: { alias: { "@orbit/core": fileURLToPath(new URL("./orbit/core/src", import.meta.url)) } } }
`,
  );
  write(
    "index.html",
    `<!doctype html><meta charset="utf-8"><title>Orbit Player</title>
<style>body{background:#101318;text-align:center}canvas{display:block;max-width:100%;height:auto;margin:auto}button{margin:1rem;padding:.6rem 2rem}</style>
<button disabled>Play / Restart</button><script type="module" src="./src/main.ts"></script>`,
  );
  write("src/main.ts", main);
  write(
    "README.md",
    "# Orbit player\n\nReview package.json and scripts before installing dependencies. Run npm install, then npm run dev or npm run build. Existing npm commands take precedence. The visual player loads the active scene. Project component scripts are included as data and never executed automatically. Edit src/main.ts for custom behavior. Re-export after changing modules.\n",
  );
  saveBlob("orbit-developer.zip", new Blob([new Uint8Array(zipSync(out))]));
}
