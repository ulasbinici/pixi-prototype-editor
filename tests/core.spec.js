import { compileBehaviors } from "../packages/runtime/src/components/particleBehaviors.ts";
import {
  makeBehavior,
  behaviorTypes,
  checkBehaviors,
  normalizeEmitter,
} from "@orbit/core";
import { births, particlePresets, checkEmitter, duration } from "@orbit/core";
import {
  cameraOf,
  activeCamera,
  nativeProps,
  upgradeNative,
  makeNative,
  blank,
  sprite,
} from "@orbit/core";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {
  activeModules,
  cameraPose,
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

test("camera offsets, small worlds and invalid settings", async () => {
  const files = await loadFolderFiles(
    (path) => readFile("example-projects/camera-lab/" + path),
    [],
    "demo.project.orbit",
  );
  const {
    scenes: [scene],
  } = await readProjectFiles(files);
  expect(cameraPose(scene, { x: 520, y: 360 })).toEqual({
    x: -520,
    y: -360,
    zoom: 2,
  });
  scene.camera.zoom = 0.5;
  expect(cameraPose(scene, { x: 520, y: 360 })).toEqual({
    x: 320,
    y: 180,
    zoom: 0.5,
  });
  for (const patch of [{ zoom: 0 }, { target: "missing" }, { bounds: {} }])
    expect(() =>
      check({ ...scene, camera: { ...scene.camera, ...patch } }),
    ).toThrow(/camera/);
  delete scene.camera;
  expect(cameraPose(scene)).toEqual({ x: 0, y: 0, zoom: 1 });
});

test("Collision Lab export reopens with all layers, camera, atlas and collision cells", async () => {
  const files = await loadFolderFiles(
    (p) => readFile("example-projects/tilemap-lab_collision/" + p),
    [],
    "demo.project.orbit",
  );
  const original = (await readProjectFiles(files)).scenes[0];
  const path = "scenes/valley.scene.orbit";
  const exported = {
    ...files,
    [path]: new TextEncoder().encode(serializeScene(original).json),
  };
  const scene = (await readProjectFiles(exported)).scenes[0];
  expect(scene).toEqual(original);
  expect(scene.items.filter((i) => i.tilemap)).toHaveLength(6);
  expect(scene.assets[0].frames).toHaveLength(16);
  expect(
    scene.items.find((i) => i.id === "Terrain").tilemap.collisions,
  ).toContain("Hazard");
});

test("native components reject duplicates and invalid values", () => {
  const s = blank(),
    i = {
      ...sprite("", "Root", 0, 0),
      group: true,
      nativeComponents: [makeNative("orbit.parallax")],
    };
  s.items.push(i);
  check(s);
  i.nativeComponents.push(makeNative("orbit.parallax"));
  expect(() => check(s)).toThrow(/duplicate/);
  i.nativeComponents.pop();
  i.nativeComponents[0].properties.factorX = Infinity;
  expect(() => check(s)).toThrow(/parallax/);
});

test("legacy camera and parallax migrate once and native files reopen", async () => {
  for (const name of ["tilemap-lab", "native-lab"]) {
    const files = await loadFolderFiles(
      (p) => readFile("example-projects/" + name + "/" + p),
      [],
      "demo.project.orbit",
    );
    const {
      scenes: [s],
    } = await readProjectFiles(files);
    const layer = s.items.find((i) => i.name === "Summits");
    expect(layer.tilemap.parallaxX).toBeUndefined();
    expect(nativeProps(layer, "orbit.parallax").factorX).toBe(0.25);
    const cam = activeCamera(s);
    expect(cam.camera).toBeUndefined();
    expect(cameraOf(cam).zoom).toBe(1);
    const json = serializeScene(s).json;
    upgradeNative(s);
    expect(serializeScene(s).json).toEqual(json);
    cam.nativeComponents[0].enabled = false;
    expect(activeCamera(s)).toBeUndefined();
    expect(() => check(s)).toThrow(/active camera/);
    delete s.activeCamera;
    check(s);
    cam.nativeComponents[0].properties.target = "missing";
    expect(() => check(s)).toThrow(/camera/);
  }
});

test("Rapier activation follows enabled components and rejects bad collider dimensions", () => {
  const s = blank();
  const c = makeNative("orbit.collider2d");
  const item = {
    ...sprite("", "Block", 40, 40),
    group: true,
    nativeComponents: [c],
  };
  s.items.push(item);
  check(s);
  expect(activeModules([s])).toEqual(["physics"]);
  c.enabled = false;
  expect(activeModules([s])).toEqual([]);
  expect(activeModules([s], ["physics"])).toEqual(["physics"]);
  c.properties.width = -1;
  expect(() => check(s)).toThrow(/Collider2D/);
});

test("emission windows, pool limits and invalid particle settings", () => {
  const p = {
    ...particlePresets.Fountain,
    start: 1,
    burst: 5,
    rate: 0,
    duration: 2,
    life: 0.5,
  };
  function count(t) {
    let n = 0;
    births(p, t, () => n++);
    return n;
  }
  expect([count(0), count(1), count(1.5), count(3)]).toEqual([0, 5, 0, 5]);
  p.life = 10;
  p.rate = 240;
  p.duration = 0.05;
  p.burst = 256;
  expect(count(100)).toBe(1024);
  for (const patch of [
    { rate: -1 },
    { burst: 0.1 },
    { seed: NaN },
    { colorMid: "red" },
    { texture: "missing" },
    { duration: 0 },
    { path: "code" },
  ])
    expect(() => checkEmitter({ ...p, ...patch }, [])).toThrow(/particle/i);
  const s = blank();
  s.items.push({
    ...sprite("", "FX", 20, 20),
    group: true,
    nativeComponents: [
      {
        type: "orbit.particles",
        enabled: true,
        properties: { ...p, loop: false },
      },
    ],
  });
  check(s);
  expect(duration(s)).toBeCloseTo(11.05);
});

test("behavior registry validates curves and migrates old particle settings", async () => {
  expect(() =>
    checkBehaviors([
      makeBehavior("spawnTorus", { minRadius: 90, maxRadius: 10 }),
    ]),
  ).toThrow();
  for (const type of behaviorTypes) checkBehaviors([makeBehavior(type)]);
  const raw = JSON.parse(
    await readFile(
      "example-projects/particle-lab/scenes/star-trail.scene.orbit",
      "utf8",
    ),
  );
  const legacy = {
    texture: "star",
    frame: "",
    loop: true,
    additive: true,
    start: 0,
    duration: 2,
    rate: 38,
    burst: 0,
    life: 0.75,
    angle: 180,
    spread: 64,
    speed: 85,
    gravity: 30,
    spin: 160,
    seed: 17,
    sizeStart: 15,
    sizeMid: 9,
    sizeEnd: 0,
    alphaStart: 1,
    alphaMid: 0.85,
    alphaEnd: 0,
    colorStart: "#fff9d6",
    colorMid: "#ffb54a",
    colorEnd: "#fa3879",
  };
  const current = normalizeEmitter(legacy);
  checkEmitter(current, raw.assets);
  expect(
    current.behaviors.find((b) => b.type === "color").config.color[1].value,
  ).toEqual(legacy.colorMid);
  expect(current.offsetX).toBe(0);
  expect(() =>
    checkBehaviors([makeBehavior("color"), makeBehavior("rngcolor")]),
  ).toThrow();
  expect(() =>
    checkBehaviors([
      makeBehavior("alpha", {
        alpha: [
          { time: 0, value: 2 },
          { time: 1, value: 0 },
        ],
      }),
    ]),
  ).toThrow();
  expect(() =>
    checkBehaviors([makeBehavior("moveSpeedStatic", { min: 300, max: 15 })]),
  ).toThrow();
});

test("torus births fill the annulus without entering the hole", () => {
  const sample = compileBehaviors([makeBehavior("spawnTorus")], {});
  const radii = Array.from({ length: 256 }, (_, seed) => {
    const p = { x: 0, y: 0, texture: { width: 1, height: 1 } };
    sample(p, 0, 0, seed, seed, 0, 0);
    return Math.hypot(p.x, p.y);
  });
  expect(Math.min(...radii)).toBeGreaterThanOrEqual(40);
  expect(Math.max(...radii)).toBeLessThanOrEqual(80);
  expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(35);
});
