import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
export default defineConfig({
  root: import.meta.dirname,
  resolve: { alias: {
    "$editor": import.meta.dirname + "/src/editor",
    "$components": import.meta.dirname + "/src/components",
  } },
  publicDir: false,
  build: { outDir: "../../dist", emptyOutDir: true },
  plugins: [svelte()],
});
