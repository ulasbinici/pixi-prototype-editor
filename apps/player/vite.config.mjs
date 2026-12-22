import { defineConfig } from "vite";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  publicDir: false,
  build: { outDir: "../studio/public/player", emptyOutDir: true },
  plugins: [
    {
      name: "orbit-player-files",
      writeBundle(options, bundle) {
        const files = {};
        for (const [path, entry] of Object.entries(bundle)) {
          const ids = entry.type === "chunk" ? entry.moduleIds.join(" ") : "";
          files[path] = ids.includes("@dimforge/rapier")
            ? "physics"
            : ids.includes("@esotericsoftware/")
              ? "spine"
              : ids.includes("@pixi/sound/")
                ? "audio"
                : "base";
        }
        files["index.html"] = "base";
        writeFileSync(
          resolve(options.dir, "inventory.json"),
          JSON.stringify(files, null, 2),
        );
      },
    },
  ],
});
