import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
export default defineConfig({
  root: "apps/studio",
  publicDir: "../../public",
  build: { outDir: "../../dist", emptyOutDir: true },
  plugins: [svelte()],
});
