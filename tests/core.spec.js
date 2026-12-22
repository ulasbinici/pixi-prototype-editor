import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {
  syncPackage,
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

test("package sync preserves developer scripts and overrides", () => {
  const a = syncPackage(
    { scripts: { dev: "custom" }, dependencies: { other: "1" } },
    ["audio", "spine"],
  );
  a.dependencies["@pixi/sound"] = "custom";
  const b = syncPackage(a, []);
  expect(b.dependencies).toEqual({
    "pixi.js": "^8.24.0",
    gsap: "^3.15.1",
    other: "1",
    "@pixi/sound": "custom",
  });
  expect(b.scripts.dev).toBe("custom");
  expect(syncPackage(b, [])).toEqual(b);
});

for (const [folder, file, modules] of [
  ["motion-lab", "demo", []],
  ["component-lab", "lab", ["audio"]],
]) {
  test(folder + " declares the dependencies of its resources", async () => {
    const files = await loadFolderFiles(
      (path) => readFile("example-projects/" + folder + "/" + path),
      [],
      file + ".project.orbit",
    );
    const project = await readProjectFiles(files);
    expect(project.enabled).toEqual([]);
    expect(project.modules).toEqual(modules);
    expect(project.packageJson).toEqual(
      syncPackage({ private: true }, modules),
    );
  });
}
