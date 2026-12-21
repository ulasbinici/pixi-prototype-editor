import { defineConfig } from "vite";
export default defineConfig({
  root: import.meta.dirname,
  build: {
    lib: { entry: "src/index.ts", formats: ["es"], fileName: "orbit-runtime" },
    rolldownOptions: {
      external: [
        "pixi.js",
        "@pixi/sound",
        "@esotericsoftware/spine-pixi-v8",
        "gsap",
      ],
    },
  },
});
