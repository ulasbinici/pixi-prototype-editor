import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {
  loadFolderFiles,
  readProjectFiles,
  serializeScene,
  parseProjectManifest,
  validateProjectPaths,
  check,
} from "@orbit/core";

test("read the project in Node without a renderer or DOM", async () => {
  const files = await loadFolderFiles(
    (path) => readFile("example-projects/space-example/" + path),
    [],
    "demo.project.orbit",
  );
  const { scenes, active, scripts } = await readProjectFiles(files);
  expect(scenes[active].name).toBe("Lunar Drift");
  expect(scenes[2].name).toBe("Spine Boy Playground");
  expect(scripts["Button.ts"]).toContain("extends Component");
  const { json } = serializeScene(scenes[active]);
  expect(JSON.parse(json)).toEqual(
    JSON.parse(files["scenes/lunar-drift.scene.orbit"].toString()),
  );
  const invalid = structuredClone(scenes[active]);
  invalid.items[0].parent = invalid.items[0].id;
  expect(() => check(invalid)).toThrow("Invalid hierarchy");
});
test("reject invalid scene indices and unsafe file paths", () => {
  for (const active of [-1, 1, 0.5])
    expect(() =>
      parseProjectManifest({ version: 1, count: 1, active }),
    ).toThrow();
  expect(() => validateProjectPaths(["../scene.json"])).toThrow();
  expect(() =>
    validateProjectPaths(["scripts/Foo.ts", "scripts/foo.ts"]),
  ).toThrow();
});

test("module declarations accept only supported IDs", () => {
  const base = { version: 1, count: 1, active: 0 };
  expect(parseProjectManifest({ ...base, modules: ["audio"] }).enabled).toEqual(
    ["audio"],
  );
  expect(() => parseProjectManifest({ ...base, modules: ["unknown"] })).toThrow(
    /module/,
  );
});
