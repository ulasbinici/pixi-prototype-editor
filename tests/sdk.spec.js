import { runInNewContext } from "node:vm";
import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
import { ComponentRegistry, inspectSDK } from "@orbit/sdk";
import ts from "typescript";
import {
  createPrefab,
  placePrefab,
  editPrefab,
  validConfig,
  remapReferences,
} from "@orbit/core";
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});

test("SDK reads declarative metadata and rejects executable defaults and duplicate definitions", async () => {
  const source = await readFile(
    "example-projects/component-lab/scripts/FlightKit.ts",
    "utf8",
  );
  const parse = (code) =>
    inspectSDK(
      ts,
      ts.createSourceFile("FlightKit.ts", code, ts.ScriptTarget.Latest, true),
    );
  const plugin = parse(source);
  expect(plugin.components.map((c) => c.name)).toEqual([
    "LaunchButton",
    "Flight",
  ]);
  const registry = new ComponentRegistry();
  registry.register("FlightKit.ts", plugin);
  expect(
    registry.resolve({ script: "FlightKit.ts", component: "Flight" }).fields[1]
      .element.kind,
  ).toBe("Group");
  expect(() =>
    parse(source.replace('string("fly")', "string(getValue())")),
  ).toThrow(/literal/);
  expect(() =>
    parse(source.replace('name: "Flight"', 'name: "LaunchButton"')),
  ).toThrow(/duplicate/);
  const config = {
    rows: [{ target: { $ref: "SceneObject", id: "ship" }, text: "ship" }],
  };
  remapReferences(config, "SceneObject", new Map([["ship", "new"]]));
  expect(config.rows[0]).toEqual({
    target: { $ref: "SceneObject", id: "new" },
    text: "ship",
  });
  expect(validConfig({ rows: [{ x: Infinity }] })).toBe(false);
});

test("component lab edits groups, runs trusted actions and restores references from ZIP", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/component-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  const panel = page.locator(".componentBox").first();
  const launch = page.getByRole("button", { name: /Test launch/ });
  await expect(launch).toBeVisible({ timeout: 12000 });
  await page.screenshot({ path: "test-results/lab.png" });
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(panel.getByLabel("target")).toHaveValue("Scout");
  await expect(
    panel.getByLabel("sound").locator("option:checked"),
  ).toContainText("Launch");
  await expect(
    panel.getByLabel("icon").locator("option:checked"),
  ).toContainText("rocket");
  await page.getByLabel("Add Component").selectOption("FlightKit.ts#Flight");
  const flight = page.locator(".componentBox").last();
  await flight.getByLabel("seconds").fill("11");
  await flight.getByLabel("seconds").press("Tab");
  await expect(flight.getByLabel("seconds")).toHaveValue("10");
  await flight.getByText("+ Add route").click();
  await flight.getByLabel("dx").fill("42");
  await flight.getByLabel("dx").press("Tab");
  await page.getByRole("button", { name: "Console", exact: true }).click();
  await launch.click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  await expect(page.locator(".console")).toContainText("Flight started 3", {
    timeout: 10000,
  });
  await expect(page.locator(".console")).toContainText(
    "Beacon received ignition",
  );
  await expect(page.locator(".console")).toContainText(
    "Launch Scout rocket.png",
  );
  const stage = await page.locator(".stage").boundingBox();
  await page.mouse.click(
    stage.x + (stage.width * 230) / 1280,
    stage.y + (stage.height * 418) / 720,
  );
  await expect(
    page.locator(".console pre").filter({ hasText: "Flight started 3" }),
  ).toHaveCount(2);
  await page.keyboard.press("Space");
  await expect(
    page.locator(".console pre").filter({ hasText: "Flight started 3" }),
  ).toHaveCount(3);
  await page.getByTitle("Stop", { exact: true }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  const download = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const zip = await readFile(await (await download).path());
  const scene = JSON.parse(strFromU8(unzipSync(zip)["scene.json"]));
  expect(scene.items.at(-1).components[1].values.route[0].dx).toBe(42);
  await page.locator("input[type=file]").first().setInputFiles({
    name: "lab.zip",
    mimeType: "application/zip",
    buffer: zip,
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  await expect(launch).toBeVisible();
  await expect(
    panel.getByLabel("icon").locator("option:checked"),
  ).toContainText("rocket");
  await expect(
    panel.getByLabel("sound").locator("option:checked"),
  ).toContainText("Launch");
  await expect(flight.getByLabel("dx")).toHaveValue("42");
  expect(errors).toEqual([]);
});

test("worker lifecycle and actions keep repeated instances independent", async () => {
  const responses = [],
    calls = [];
  const self = { postMessage: (message) => responses.push(message) };
  const component = {
    name: "Probe",
    onAwake(ctx) {
      calls.push("awake");
      ctx.state.count = 0;
    },
    onEnable() {
      calls.push("enable");
    },
    onStart() {
      calls.push("start");
    },
    actions: {
      Increment(ctx) {
        ctx.state.count++;
      },
    },
    onUpdate(ctx) {
      ctx.x = ctx.state.count;
    },
    onDisable() {
      calls.push("disable");
    },
    onDestroy() {
      calls.push("destroy");
    },
  };
  const runner = await readFile("apps/studio/src/scripting/runner.js", "utf8");
  runInNewContext(runner, {
    self,
    authoring: {},
    modules: { "Probe.ts": component },
  });
  const init = [0, 1].map((index) => ({
    index,
    script: "Probe.ts",
    component: "Probe",
    id: "shared",
    name: "Shared",
    fields: [],
  }));
  self.onmessage({ data: { init } });
  self.onmessage({
    data: {
      events: [["action", "shared", JSON.stringify([1, "Increment"])]],
      dt: 0.1,
    },
  });
  expect(responses[1].map((p) => p[2])).toEqual([0, 1]);
  self.onmessage({ data: { dispose: true } });
  expect(calls).toEqual([
    "awake",
    "awake",
    "enable",
    "enable",
    "start",
    "start",
    "disable",
    "disable",
    "destroy",
    "destroy",
  ]);
  expect(responses.at(-1)).toBe("disposed");
});

test("Native Lab exposes registered components and runs trusted drift", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/native-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();

  await page.locator(".menus summary").filter({ hasText: "Project" }).click();
  await page.getByRole("button", { name: "Package Manager" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByPlaceholder("Search packages").fill("parallax");
  await expect(dialog).toContainText("orbit.parallax");
  await expect(dialog).toContainText("Used by 6 resources");
  await dialog.getByRole("button", { name: "Close" }).click();
  await page.getByText("Summits", { exact: true }).first().click();
  const field = page.getByLabel("Parallax X");
  await expect(field).toHaveValue("0.25");
  const card = page.locator("details").filter({ has: field });
  await card.getByRole("button", { name: "Copy", exact: true }).click();
  await page.getByLabel("Remove Parallax").click();
  await expect(field).toHaveCount(0);
  await page
    .getByLabel("Add Component", { exact: true })
    .selectOption("orbit.parallax");
  await expect(field).toHaveValue("1");
  await card.getByRole("button", { name: "Paste", exact: true }).click();
  await expect(field).toHaveValue("0.25");
  await page.getByLabel("Enable Parallax").uncheck();
  await page.getByTitle("Undo", { exact: true }).click();
  await expect(page.getByLabel("Enable Parallax")).toBeChecked();
  await page.getByRole("button", { name: "Console", exact: true }).click();
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  await expect(page.locator(".console")).toContainText(
    "Cloud drift ready 0.12",
    { timeout: 12000 },
  );
  await page.getByTitle("Stop", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("Gameplay Lab routes keyboard and contacts to trusted Walker", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/gameplay-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();

  await page.getByRole("button", { name: "Console", exact: true }).click();
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  const log = page.locator(".console");
  await expect(log).toContainText("Enter Terrain Solid", { timeout: 12000 });
  await page.keyboard.press("Space");
  await expect(log).toContainText("Jump requested");
  await expect(log).toContainText("Exit Terrain Solid");
  await expect
    .poll(
      async () =>
        ((await log.textContent()) ?? "").split("Enter Terrain Solid").length -
        1,
    )
    .toBeGreaterThanOrEqual(2);
  await page.keyboard.down("ArrowRight");
  await expect(log).toContainText("Enter Terrain Hazard", { timeout: 6000 });
  await page.keyboard.up("ArrowRight");
  await page.getByTitle("Stop", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("held input is case insensitive and reset on focus loss", async () => {
  const replies = [];
  const self = { postMessage: (data) => replies.push(data) };
  const probe = {
    name: "Probe",
    onUpdate(ctx) {
      ctx.moveX(ctx.isKeyDown("d") ? 180 : 0);
    },
  };
  runInNewContext(
    await readFile("apps/studio/src/scripting/runner.js", "utf8"),
    { self, authoring: {}, modules: { "Probe.ts": probe } },
  );
  self.onmessage({
    data: {
      init: [{ id: "p", script: "Probe.ts", component: "Probe", fields: [] }],
    },
  });
  const step = (events) => {
    self.onmessage({ data: { events, dt: 1 / 60 } });
    return replies.at(-1).find((c) => c[0] === "moveX")[2];
  };
  expect(step([["onKeyDown", "", "D"]])).toBe(180);
  expect(step([])).toBe(180);
  expect(step([["onKeyUp", "", "d"]])).toBe(0);
  expect(step([["onKeyDown", "", "d"], ["clearKeys"]])).toBe(0);
});

test("Skybridge Creek drives Spine animation from player input", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/platform-game");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();

  await page.getByRole("button", { name: "Console", exact: true }).click();
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  const log = page.locator(".console");
  await expect(log).toContainText("Hero idle", { timeout: 12000 });
  await page.keyboard.down("ArrowRight");
  await expect(log).toContainText("Hero run");
  await page.keyboard.press("Space");
  await expect(log).toContainText(/Hero jump[\s\S]*Hero run/);
  await page.keyboard.up("ArrowRight");
  await expect(log).toContainText(/Hero idle[\s\S]*Hero jump[\s\S]*Hero run/);
  await page.keyboard.down("j");
  await expect(log).toContainText("Bolt fired");
  await expect(log).toContainText("Sentry down");
  await page.keyboard.up("j");
  await page.keyboard.down("ArrowRight");
  await expect(log).toContainText("Respawn 80", { timeout: 8000 });
  await expect(log).toContainText("Game over", { timeout: 12000 });
  await page.keyboard.press("r");
  await expect(log).toContainText("Level restarted");
  await page.keyboard.up("ArrowRight");
  await page.getByTitle("Stop", { exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const files = unzipSync(await readFile(await (await download).path()));
  const sceneFile = Object.keys(files).find(
    (path) => path === "scene.json" || path.endsWith(".scene.orbit"),
  );
  const scene = JSON.parse(strFromU8(files[sceneFile]));
  expect(scene.prefabs.map((p) => p.id)).toContain("Sentry");
  expect(files["scripts/Walker.ts"]).toBeDefined();
  for (const asset of [...scene.assets, ...scene.sounds])
    expect(files[asset.path]).toBeDefined();
  expect(scene.items.find((i) => i.id === "Hero").x).toBe(80);
  expect(errors).toEqual([]);
});

test("Night Relay starts, jumps, collides and retries", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/infinite-runner");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();

  await page.getByRole("button", { name: "Console", exact: true }).click();
  // Crop only the digits on the opaque counter, excluding scrolling scenery.
  const score = async () => {
    const b = await page.locator(".stage").boundingBox();
    return page.screenshot({
      clip: {
        x: b.x + (1470 * b.width) / 1920,
        y: b.y + (70 * b.height) / 1080,
        width: (250 * b.width) / 1920,
        height: (80 * b.height) / 1080,
      },
    });
  };
  const initial = await score();
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  const log = page.locator(".console");
  await expect(log).toContainText("Run · Night Relay", { timeout: 12000 });
  const zero = await score();
  await page.keyboard.press("Space");
  await expect(log).toContainText("Running");
  await page.keyboard.press("ArrowUp");
  await expect(log).toContainText("Jump");
  await expect(log).toContainText("Signal lost", { timeout: 7000 });
  expect((await score()).equals(zero)).toBe(false);
  await page.keyboard.press("Space");
  await expect(log).toContainText(/Running[\s\S]*Signal lost[\s\S]*Running/);
  await page.getByTitle("Stop", { exact: true }).click();
  await expect.poll(async () => (await score()).equals(initial)).toBe(true);
  expect(errors).toEqual([]);
});

test("Night Relay prefab edits propagate across slots and respect overrides", async () => {
  const scene = JSON.parse(
    await readFile(
      "example-projects/infinite-runner/scenes/night.scene.orbit",
      "utf8",
    ),
  );
  const node = (id) => scene.items.find((i) => i.id === id);
  expect(scene.prefabs).toHaveLength(5);
  expect(node("ScoreText")).toMatchObject({ parent: "Score", text: "00000" });
  for (const template of scene.prefabs) {
    const members = scene.items.filter((i) => i.prefab?.id === template.id);
    const first = members.find((i) => !i.group);
    const copies = members.filter((i) => i.prefab.key === first.prefab.key);
    expect(copies).toHaveLength(template.id.startsWith("obstacle-") ? 3 : 5);
    first.alpha = 0.4;
    copies[1].alpha = 0.6;
    editPrefab(scene, first.id, "apply");
    expect(node(copies[1].id).alpha).toBe(0.6);
    expect(node(copies[2].id).alpha).toBe(0.4);
    editPrefab(scene, copies[1].id, "revert");
    expect(node(copies[1].id).alpha).toBe(0.4);
  }
});

test("grouped SDK shares live state and commands with flat calls", async () => {
  const replies = [];
  const self = { postMessage: (data) => replies.push(data) };
  const probe = {
    name: "Probe",
    onStart(ctx) {
      ctx.x = 4;
      ctx.scene.setText("label", ctx.self.id);
      ctx.camera.setActive("cam");
      ctx.camera.setZoom(2, "cam");
      ctx.events.emit("ready");
    },
    onEvent(ctx, signal) {
      if (signal === "ready") ctx.self.y = 3;
    },
    onUpdate(ctx) {
      ctx.self.x += ctx.physics.body.velocityX;
      ctx.physics.moveX(ctx.input.isKeyDown("a") ? ctx.x : 0);
    },
  };
  runInNewContext(
    await readFile("apps/studio/src/scripting/runner.js", "utf8"),
    { self, authoring: {}, modules: { "Probe.ts": probe } },
  );
  self.onmessage({
    data: {
      init: [{ id: "p", script: "Probe.ts", component: "Probe", fields: [] }],
    },
  });
  expect(replies[0]).toEqual([
    ["text", "label", "p"],
    ["camera", "cam"],
    ["cameraZoom", "cam", 2],
    ["pose", "p", 4, 3, 0, 1],
  ]);
  for (const velocityX of [1, 2]) {
    self.onmessage({
      data: {
        bodies: new Map([["p", { velocityX }]]),
        events: [["onKeyDown", "", "A"]],
        dt: 1 / 60,
      },
    });
  }
  expect(replies[2]).toEqual([
    ["moveX", "p", 7],
    ["pose", "p", 7, 3, 0, 1],
  ]);
});

async function scriptProbe(component, items, fields = [], resources = {}) {
  const replies = [];
  const self = { postMessage: (data) => replies.push(data) };
  runInNewContext(
    await readFile("apps/studio/src/scripting/runner.js", "utf8"),
    {
      self,
      authoring: {},
      modules: { "Probe.ts": { name: "Probe", ...component } },
    },
  );
  function step(data) {
    self.onmessage({ data });
    const result = replies.at(-1);
    if (typeof result === "string" && result !== "disposed")
      throw Error(result);
    return result;
  }
  const initial = step({
    resources: { items, ...resources },
    init: [{ id: "p", script: "Probe.ts", component: "Probe", fields }],
  });
  return { initial, step };
}

test("typed text fields reject non-text targets and follow prefab copies", async () => {
  const scene = JSON.parse(
    await readFile(
      "example-projects/infinite-runner/scenes/night.scene.orbit",
      "utf8",
    ),
  );
  const binding = scene.items.find((i) => i.id === "Hero").components[0];
  const score = scene.items.find((i) => i.id === "Score");
  score.components = [structuredClone(binding)];
  const copy = placePrefab(scene, createPrefab(scene, "Score").id, 0, 0);
  const ref = scene.items.find((i) => i.id === copy).components[0].values
    .scoreText;
  expect(ref.id).not.toBe("ScoreText");
  expect(scene.items.find((i) => i.id === ref.id).parent).toBe(copy);
  const source = await readFile(
    "example-projects/infinite-runner/scripts/Runner.ts",
    "utf8",
  );
  const fields = inspectSDK(
    ts,
    ts.createSourceFile("Runner.ts", source, ts.ScriptTarget.Latest, true),
  ).components[0].fields;
  const field = fields.find((f) => f.name === "scoreText");
  expect(field.target).toBe("text");
  let props;
  const { initial } = await scriptProbe(
    {
      onStart(ctx) {
        props = ctx.props;
        props.scoreText.text = "12345";
      },
    },
    scene.items,
    [
      { ...field, value: ref },
      { ...field, name: "invalid", value: "Hero" },
    ],
  );
  expect(props.invalid).toBeUndefined();
  expect(props.scoreText.text).toBe("12345");
  expect(initial).toContainEqual(["text", ref.id, "12345"]);
});

test("scene queries distinguish IDs, repeated names and text targets", async () => {
  let scene;
  const { initial } = await scriptProbe(
    {
      onStart(ctx) {
        scene = ctx.scene;
        scene.find("b").display(10, 2);
        scene.findText("a").text = "new";
      },
    },
    [
      { id: "a", name: "Label", text: "old" },
      { id: "b", name: "Label", parentId: "a", x: 12 },
    ],
  );
  expect(scene.find("Label")).toBeUndefined();
  expect(scene.findText("b")).toBeUndefined();
  expect(scene.findText("a").text).toBe("new");
  expect(scene.find("b")).toMatchObject({ x: 12, parentId: "a" });
  expect(scene.findAllByName("Label").map((item) => item.id)).toEqual([
    "a",
    "b",
  ]);
  expect(scene.findAllByName("missing")).toEqual([]);
  expect(initial).toContainEqual(["display", "b", 10, 2, 1, false]);
});

test("script clock, audio and targeted events share the worker lifecycle", async () => {
  const observed = [];
  const { initial, step } = await scriptProbe(
    {
      onStart(ctx) {
        observed.push(
          ctx.time.frame,
          ctx.time.elapsed,
          ctx.audio.play("missing"),
          ctx.events.send(undefined, "oops"),
        );
        ctx.audio.play("bank/jump");
        ctx.events.send(ctx.scene.find("p"), "ready");
      },
      onEvent(ctx, signal) {
        observed.push(signal);
      },
      onUpdate(ctx) {
        observed.push(ctx.time.frame, ctx.time.delta, ctx.time.elapsed);
      },
      onDestroy(ctx) {
        observed.push(ctx.time.elapsed);
      },
    },
    [{ id: "p" }],
    [],
    { cues: ["bank/jump"] },
  );
  expect(initial.filter(([op]) => op === "sound")).toEqual([
    ["sound", "bank/jump"],
  ]);
  step({ dt: 0.25 });
  step({ events: [] });
  step({ dt: 0.5 });
  step({ dispose: true });
  expect(observed).toEqual([
    0,
    0,
    false,
    false,
    "ready",
    1,
    0.25,
    0.25,
    2,
    0.5,
    0.75,
    0.75,
  ]);
});
