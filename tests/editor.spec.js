import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { zipSync, strToU8, unzipSync, strFromU8 } from "fflate";
import { build } from "vite";
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});
async function openExample(page) {
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/space-example");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await expect(page.getByLabel("Active scene").locator("option")).toHaveCount(
    3,
  );
}

test("Studio starts with a blank project and never fetches example resources", async ({
  page,
}) => {
  const urls = [];
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    urls.push(path);
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await expect(page.getByTitle("New scene")).toBeEnabled();
  await expect(page.getByLabel("Active scene").locator("option")).toHaveCount(
    1,
  );
  await expect(page.getByLabel("Active scene")).toContainText("Untitled");
  await expect(page.locator(".row, .assetBadge")).toHaveCount(0);
  await expect(page.locator(".assets [title^='Open ']")).toHaveCount(0);
  const saved = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const data = unzipSync(await readFile(await (await saved).path()));
  expect(Object.keys(data)).toEqual(["scene.json"]);
  expect(JSON.parse(strFromU8(data["scene.json"]))).toMatchObject({
    assets: [],
    items: [],
    clips: [],
  });
  expect(
    urls.filter((p) =>
      /example|fonts\/|\.(orbit|png|fnt|skel|wav|ts)$/.test(p),
    ),
  ).toEqual([]);
});
test("TypeScript playground bindings, click, compile and stop", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 300));
  });
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await page.getByLabel("Active scene").selectOption("2");
  await page.getByRole("button", { name: "Project", exact: true }).click();
  await page.getByRole("button", { name: "Filter project files" }).click();
  await page.getByRole("checkbox", { name: "Scripts", exact: true }).check();
  await page.keyboard.press("Escape");
  await page.locator(".assets button[title^='Open ']").first().click();
  await expect(page.locator(".diagnostic")).toContainText("No errors", {
    timeout: 10000,
  });
  await page.screenshot({ path: "test-results/scripts.png" });
  await expect(page.locator(".componentBox")).toHaveCount(2);
  await expect(
    page.locator(".componentBox").getByLabel("animation"),
  ).toHaveValue("shoot");
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  await expect(page.locator(".console")).toContainText(
    "Run · Spine Boy Playground",
  );
  const stage = page.locator(".stage");
  const box = await stage.boundingBox();
  await page.mouse.click(
    box.x + box.width / 2,
    box.y + (box.height * 598) / 720,
  );
  await expect(page.locator(".console")).toContainText("JUMP jump");
  await page.keyboard.press("s");
  await expect(page.locator(".console")).toContainText("SHOOT shoot");
  await page.getByTitle("Stop", { exact: true }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Project", exact: true }).click();
  await page.getByRole("button", { name: "Filter project files" }).click();
  await page.getByRole("checkbox", { name: "Scripts", exact: true }).check();
  await page.keyboard.press("Escape");
  await page.getByLabel("Script name").fill("Spin");
  await page.getByTitle("Create TypeScript file").click();
  await page.getByLabel("Add Component").selectOption("Spin.ts");
  await expect(
    page.locator(".componentBox").last().getByLabel("speed"),
  ).toHaveValue("90");
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.insertText('\nconst broken: number = "oops";');
  await expect(page.locator(".diagnostic")).toContainText("not assignable");
  await page.keyboard.press("Control+End");
  await page.keyboard.press("Shift+Home");
  await page.keyboard.press("Backspace");
  await expect(page.locator(".diagnostic")).toContainText("No errors");
  await page.keyboard.press("Control+End");
  await page.keyboard.insertText("\n// roundtrip");
  const saved = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const zip = await readFile(await (await saved).path());
  expect(strFromU8(unzipSync(zip)["scripts/Spin.ts"])).toContain("roundtrip");
  await page.locator("input[type=file]").first().setInputFiles({
    name: "scripts.zip",
    mimeType: "application/zip",
    buffer: zip,
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  await page.getByRole("button", { name: "Console", exact: true }).click();
  await expect(page.locator(".console")).toContainText(
    "Run · Spine Boy Playground",
  );
  await page.keyboard.press("s");
  await expect(page.locator(".console")).toContainText("SHOOT shoot");
  expect(errors).toEqual([]);
});
test("project folder round trip, external edits and example directory", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.showDirectoryPicker = async () =>
      (await navigator.storage.getDirectory()).getDirectoryHandle("OrbitTest", {
        create: true,
      });
  });
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  const picker = page.getByLabel("Active scene");
  await picker.selectOption("2");
  const menu = page.locator(".fileMenu summary").filter({ hasText: "File" });
  await menu.click();
  await page.getByText("Save Project to Folder…", { exact: true }).click();
  await expect(page.locator(".notice")).toHaveText("Saved to OrbitTest");
  await picker.selectOption("1");
  await page.keyboard.press("Control+s");
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const root = await window.showDirectoryPicker();
        return JSON.parse(
          await (
            await (await root.getFileHandle("main.project.orbit")).getFile()
          ).text(),
        ).active;
      }),
    )
    .toBe(1);
  await picker.selectOption("0");
  await menu.click();
  await page.getByText("Open Project Folder…", { exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await expect(picker).toHaveValue("1");
  await page.evaluate(async () => {
    const dir = await (
      await window.showDirectoryPicker()
    ).getDirectoryHandle("scripts");
    const out = await (await dir.getFileHandle("Button.ts")).createWritable();
    await out.write("// external edit");
    await out.close();
  });
  await page.getByTitle("Save project folder").click();
  await expect(page.locator(".notice")).toContainText(
    "Changed outside Orbit: scripts/Button.ts",
  );
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/space-example");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await expect(picker.locator("option")).toHaveCount(3);
  await picker.selectOption("2");
  await expect(picker).toContainText("Spine Boy Playground");
  await expect(page.locator(".componentBox")).toHaveCount(2);
});
test("edit, preview, export and reopen", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  await page.screenshot({ path: "test-results/editor.png" });
  const scaleX = page.locator(".extraTransform input").first();
  const scaleY = page.locator(".extraTransform input").nth(1);
  const initialX = Number(await scaleX.inputValue());
  const initialY = Number(await scaleY.inputValue());
  await page.getByTitle("Flip horizontal").click();
  await expect(scaleX).toHaveValue(String(-initialX));
  await expect(scaleY).toHaveValue(String(initialY));
  await scaleY.fill("-1.25");
  await scaleY.press("Tab");
  await page.getByTitle("Flip vertical").click();
  await expect(scaleY).toHaveValue("1.25");
  await page.getByTitle("Undo").click();
  await expect(scaleY).toHaveValue("-1.25");
  await page.getByTitle("Undo").click();
  const box = await page.locator(".bounds").boundingBox();
  const x = page.locator(".props input").first();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 39, box.y + box.height / 2, {
    steps: 3,
  });
  await page.mouse.up();
  await expect(x).not.toHaveValue("477");
  await expect(scaleX).toHaveValue(String(-initialX));
  await page.getByTitle("Undo").click();
  await page.getByTitle("Flip horizontal").click();
  await expect(scaleX).toHaveValue(String(initialX));
  await expect(x).toHaveValue("477");
  await page.getByText("Timeline", { exact: true }).click();
  await page.getByTitle("Play / Pause").click();
  await expect(page.locator(".transport code")).not.toHaveText("0.00 s");
  await page.getByTitle("Stop", { exact: true }).click();
  await expect(x).toHaveValue("477");
  await page.getByLabel("Position X key 2").click();
  await page.getByLabel("Incoming ease").selectOption("bounce.out");
  await page.screenshot({ path: "test-results/timeline.png" });
  await page.getByTitle("Keyframe Rotation").click();
  const val = page.getByLabel("Key value");
  await val.fill("90");
  await val.press("Tab");
  await page.getByLabel("Key time").fill("1.5");
  await page.getByLabel("Key time").press("Tab");
  await expect(page.getByLabel("Rotation key 1.5")).toBeVisible();
  await page.getByLabel("Playhead seconds").fill("0.75");
  await page.getByLabel("Playhead seconds").press("Tab");
  await expect(page.locator(".props input").nth(3)).toHaveValue("45");
  await page.getByLabel("Rotation key 1.5").click();
  await page.getByTitle("Delete keyframe").click();
  await expect(page.getByLabel("Rotation key 1.5")).toHaveCount(0);
  await page.getByTitle("Undo").click();
  await expect(page.getByLabel("Rotation key 1.5")).toHaveCount(1);
  const rotation = await page.getByLabel("Rotation key 1.5").boundingBox();
  const cx = rotation.x + rotation.width / 2;
  const cy = rotation.y + rotation.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 50, cy, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByLabel("Key time")).not.toHaveValue("1.5");
  await page.getByTitle("Undo").click();
  await expect(page.getByLabel("Rotation key 1.5")).toHaveCount(1);
  const rows = page.locator(".row .name");
  await rows.first().dragTo(rows.last(), { targetPosition: { x: 30, y: 26 } });
  await expect(rows.last()).toHaveText("Rocket");
  await page.getByTitle("Undo").click();
  await expect(rows.first()).toHaveText("Rocket");
  await page.getByTitle("Redo").click();
  await expect(rows.last()).toHaveText("Rocket");
  await rows.last().dragTo(rows.nth(1), { targetPosition: { x: 30, y: 3 } });
  await expect(rows.nth(1)).toHaveText("Rocket");
  const save = async (selector) => {
    const pending = page.waitForEvent("download");
    await selector.click();
    return readFile(await (await pending).path());
  };
  const doc = JSON.parse(
    (await save(page.getByText("Export JSON"))).toString(),
  );
  expect(doc.clips[0].ease).toBe("bounce.out");
  expect(doc.items.at(-2).name).toBe("Rocket");
  const zip = await save(page.getByTitle("Save project ZIP"));
  const data = unzipSync(zip);
  expect(JSON.parse(strFromU8(data["project.json"]))).toMatchObject({
    active: 0,
    count: 3,
  });
  expect(JSON.parse(strFromU8(data["scenes/1/scene.json"])).name).toBe(
    "Spine Boy Walk",
  );
  expect(JSON.parse(strFromU8(data["scene.json"]))).toEqual(doc);
  expect(doc.assets.every((a) => !("frames" in a))).toBe(true);
  expect(doc.assets.find((a) => a.name === "Space Kit").path).toBe(
    "assets/space-kit.json",
  );
  const kit = JSON.parse(strFromU8(data["assets/space-kit.json"]));
  expect(kit.meta.image).toBe("space-kit.png");
  expect(Object.keys(kit.frames)).toHaveLength(6);
  expect(data["assets/space-kit.png"]).toBeDefined();
  const inputs = page.locator("input[type=file]");
  await inputs.last().setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(data["assets/rocket.png"]),
  });
  await expect(page.locator(".row")).toHaveCount(7);
  await inputs.first().setInputFiles({
    name: "scene.zip",
    mimeType: "application/zip",
    buffer: zip,
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await expect(page.locator(".row")).toHaveCount(6);
  const picker = page.getByLabel("Active scene");
  await picker.selectOption("1");
  await expect(page.getByLabel("Spine animation")).toHaveValue("walk");
  await page.getByTitle("New scene").click();
  await page.getByRole("dialog").getByText("Create scene").click();
  await expect(picker).toHaveValue("3");
  await expect(page.locator(".row")).toHaveCount(0);
  const third = unzipSync(await save(page.getByTitle("Save project ZIP")));
  expect(JSON.parse(strFromU8(third["project.json"]))).toMatchObject({
    active: 3,
    count: 4,
  });
  await page.getByRole("button", { name: "Delete scene" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete scene" })
    .click();
  await expect(picker.locator("option")).toHaveCount(3);
  await picker.selectOption("0");
  await expect(page.locator(".row")).toHaveCount(6);
  const entry = await openRuntime(page, data);
  const requests = [];
  page.on("request", (request) =>
    requests.push(new URL(request.url()).pathname),
  );
  const walk = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const view = await loadProjectScene("project.json", 1);
    const actor = view.nodes.get(view.scene.items[0].id);
    const start = actor.x;
    view.seek(1.5);
    const result = [view.scene.name, start, actor.x];
    view.destroy();
    return result;
  }, entry.fileName);
  expect(walk).toEqual(["Spine Boy Walk", 200, 640]);
  expect(requests).toContain("/player/scenes/1/scene.json");
  expect(
    requests.some(
      (path) =>
        path.includes("/scripts/") ||
        path.includes("/scenes/2/") ||
        path === "/player/scene.json",
    ),
  ).toBe(false);
  kit.animations = {
    cycle: Object.keys(kit.frames).slice(0, 4),
    alternate: Object.keys(kit.frames).slice(4),
  };
  data["assets/space-kit.json"] = strToU8(JSON.stringify(kit));
  const actor = doc.items.at(-1);
  actor.asset = doc.assets.find((a) => a.name === "Space Kit").id;
  actor.frame = kit.animations.cycle[0];
  actor.playback = {
    name: "cycle",
    fps: 4,
    speed: 1,
    start: 0.5,
    initial: 0,
    autoPlay: true,
    loop: true,
    pingPong: true,
    reverse: false,
    cues: [{ time: 2, name: "alternate", speed: 1, frame: 1 }],
  };
  data["scene.json"] = strToU8(JSON.stringify(doc));
  const positions = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const view = await loadProjectScene("project.json");
    const rocket = view.sprites.get(view.scene.clips[0].target);
    if (view.container.children.at(-2) !== rocket)
      throw Error("Wrong Pixi child order");
    const xs = [rocket.x];
    view.seek(1);
    xs.push(rocket.x);
    view.seek(2);
    xs.push(rocket.x);
    const anim = view.sprites.get(view.scene.items.at(-1).id);
    const steps = [0, 0.75, 1.25, 1.5, 2.1, 0.5].map((t) => {
      view.seek(t);
      return [anim.currentFrame, anim.totalFrames];
    });
    view.destroy();
    return [...xs, steps];
  }, entry.fileName);
  expect(positions[0]).toBe(477);
  expect(positions[1]).toBeGreaterThan(477);
  expect(positions[2]).toBe(830);
  expect(positions[3]).toEqual([
    [0, 4],
    [1, 4],
    [3, 4],
    [2, 4],
    [1, 2],
    [0, 4],
  ]);
  expect(errors).toEqual([]);
});
test("hierarchy, tools and render layers survive project reload", async ({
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
  await openExample(page);
  const row = (name) => page.locator(".row .name").filter({ hasText: name });
  await row("Moon").click({ modifiers: ["Shift"] });
  await page.keyboard.press("Control+g");
  await expect(row("Container")).toHaveCount(1);
  await page.getByTitle("Toggle container").click();
  await expect(row("Rocket")).toHaveCount(0);
  await page.getByTitle("Toggle container").click();
  await page.keyboard.press("w");
  const axis = page.getByTitle("Move X", { exact: true });
  const box = await axis.boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 65, box.y + 10);
  await page.mouse.up();
  await page.keyboard.press("Control+Shift+g");
  await row("Rocket").click();
  expect(
    Number(await page.locator(".props input").first().inputValue()),
  ).toBeGreaterThan(477);
  await page.keyboard.press("Control+z");
  await row("Saturn").dragTo(row("Container"));
  await row("Saturn").click();
  const parent = page.getByLabel("Parent", { exact: true });
  await expect(parent).not.toHaveValue("");
  await parent.selectOption("");
  await expect(page.locator(".props input").first()).toHaveValue("949");
  await row("Container").click();
  await page.keyboard.press("Control+c");
  await page.keyboard.press("Control+v");
  await expect(page.locator(".row")).toHaveCount(10);
  await page.keyboard.press("Control+z");
  await row("Rocket").click();
  await page.getByTitle("Create render layer").click();
  await page
    .getByLabel("Render layer", { exact: true })
    .selectOption({ label: "Layer 1" });
  await page.getByRole("button", { name: "Hierarchy", exact: true }).click();
  await page.keyboard.press("e");
  await expect(page.locator(".ring")).toBeVisible();
  await page.screenshot({ path: "test-results/scene.png" });
  const ring = await page.locator(".ring").boundingBox();
  await page.mouse.move(ring.x + 95, ring.y + 54);
  await page.mouse.down();
  await page.keyboard.down("Shift");
  await page.mouse.move(ring.x + 54, ring.y + 95);
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await expect(page.locator(".props input").nth(3)).toHaveValue("90");
  await page.keyboard.press("r");
  await expect(page.locator(".anchorDot.coincident")).toBeVisible();
  await expect(page.locator(".scaleHandle")).toHaveCount(8);
  const move = async (selector, dx, dy) => {
    const b = await page.locator(selector).boundingBox();
    const x = b.x + b.width / 2,
      y = b.y + b.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 4 });
    await page.mouse.up();
  };
  const boxBefore = await page.locator(".bounds").boundingBox();
  await move('[aria-label="Resize e"]', 0, 36);
  const boxAfter = await page.locator(".bounds").boundingBox();
  expect(boxAfter.height - boxBefore.height).toBeCloseTo(36, 0);
  expect(boxAfter.width).toBeCloseTo(boxBefore.width, 0);
  await move('[aria-label="Resize se"]', -20, 24);
  const resized = await page.locator(".bounds").boundingBox();
  expect(resized.width).toBeGreaterThan(boxAfter.width + 18);
  expect(resized.height).toBeGreaterThan(boxAfter.height + 22);
  await move(".editPivot", 24, 16);
  const fixed = await page.locator(".bounds").boundingBox();
  expect(fixed.x).toBeCloseTo(resized.x, 1);
  expect(fixed.y).toBeCloseTo(resized.y, 1);
  await expect(page.getByLabel("Pivot X")).not.toHaveValue("0");
  await expect(page.locator(".anchorDot.coincident")).toHaveCount(0);
  const anchor = await page.locator(".anchorDot").boundingBox();
  expect(anchor.x + anchor.width / 2).toBeCloseTo(fixed.x + fixed.width / 2, 1);
  expect(anchor.y + anchor.height / 2).toBeCloseTo(
    fixed.y + fixed.height / 2,
    1,
  );
  await page.screenshot({ path: "test-results/handles.png" });
  await move('[aria-label="Rotate nw"]', 35, 0);
  await expect(page.locator(".props input").nth(3)).not.toHaveValue("90");
  const pending = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const file = await (await pending).path();
  await page.getByTitle("New scene").click();
  await page.getByRole("dialog").getByText("Create scene").click();
  await expect(page.locator(".row")).toHaveCount(0);
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "test.zip",
      mimeType: "application/zip",
      buffer: await readFile(file),
    });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await expect(page.getByTitle("Toggle container")).toHaveCount(1);
  await row("Rocket").click();
  await expect(parent).not.toHaveValue("");
  await expect(
    page.getByLabel("Render layer", { exact: true }),
  ).not.toHaveValue("");
  expect(errors).toEqual([]);
});
test("pack, browse, drag, replace and reload atlas frames", async ({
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
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  const moon = page.getByTitle("Drag onto scene · Moon.png");
  await moon.click();
  await expect(moon).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".row")).toHaveCount(6);
  const kitTile = page.getByTitle("Double-click to open atlas Space Kit");
  await kitTile.click();
  await expect(kitTile).toHaveAttribute("aria-pressed", "true");
  await expect(moon).toHaveAttribute("aria-pressed", "false");
  await kitTile.dblclick();
  await page.locator(".frameTile").first().click();
  await page.locator(".frameTile").last().click();
  await expect(page.locator('.frameTile[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.locator(".row")).toHaveCount(6);
  await expect(page.locator(".frameTile")).toHaveCount(6);
  await page
    .locator(".frameTile")
    .filter({ hasText: "Astronaut.png" })
    .dragTo(page.locator(".viewport"));
  const sample = page.getByLabel("Sprite frame");
  await expect(sample).toHaveValue("Astronaut.png");
  await page.screenshot({ path: "test-results/space-kit.png" });
  const kit = page.waitForEvent("download");
  await page.getByTitle("Export atlas ZIP").click();
  await (await kit).saveAs("test-results/Space-Kit.zip");
  await sample.selectOption("Asteroid.png");
  await expect(sample).toHaveValue("Asteroid.png");
  await page.getByText("‹ All assets").click();
  await page.getByText("Create atlas").click();
  await page.getByLabel("Atlas name").fill("Space");
  await page.getByText("Pack 5 images").click();
  const frames = page.locator(".frameTile");
  await expect(frames).toHaveCount(5);
  const getFile = async (button) => {
    const pending = page.waitForEvent("download");
    await button.click();
    return readFile(await (await pending).path());
  };
  const packed = unzipSync(await getFile(page.getByTitle("Export atlas ZIP")));
  expect(
    Object.keys(JSON.parse(strFromU8(packed["Space.json"])).frames),
  ).toHaveLength(5);
  await page.getByPlaceholder("Filter frames").fill("Rock");
  await expect(frames).toHaveCount(1);
  await frames.first().dragTo(page.locator(".viewport"));
  const frame = page.getByLabel("Sprite frame");
  await expect(frame).toHaveValue("Rocket.png");
  await frame.selectOption("Moon.png");
  await page.getByPlaceholder("Filter frames").fill("");
  await page.screenshot({ path: "test-results/atlas.png" });
  await page.getByLabel("Texture source").selectOption({ label: "Rocket.png" });
  await expect(frame).toHaveCount(0);
  await page.getByLabel("Texture source").selectOption({ label: "▦ Space" });
  await frame.selectOption("Saturn.png");
  const saved = await getFile(page.getByTitle("Save project ZIP"));
  await page.getByTitle("New scene").click();
  await page.getByRole("dialog").getByText("Create scene").click();
  await page.locator("input[type=file]").first().setInputFiles({
    name: "saved.zip",
    mimeType: "application/zip",
    buffer: saved,
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await expect(frame).toHaveValue("Saturn.png");
  const files = unzipSync(saved);
  const scene = JSON.parse(strFromU8(files["scene.json"]));
  const atlas = scene.assets.find((a) => a.name === "Space");
  const meta = JSON.parse(strFromU8(files[atlas.path]));
  const pair = {
    [atlas.path.slice(7)]: files[atlas.path],
    [meta.meta.image]: files["assets/" + meta.meta.image],
  };
  expect(meta.frames).toEqual(
    JSON.parse(strFromU8(packed["Space.json"])).frames,
  );
  delete files[atlas.path];
  atlas.path = "assets/" + meta.meta.image;
  atlas.frames = Object.entries(meta.frames).map(([name, f]) => ({
    name,
    ...f.frame,
    rotated: false,
    ox: 0,
    oy: 0,
    width: f.frame.w,
    height: f.frame.h,
  }));
  files["scene.json"] = strToU8(JSON.stringify(scene));
  delete files["project.json"];
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({
      name: "legacy.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync(files)),
    });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await expect(frame).toHaveValue("Saturn.png");
  await expect(page.locator(".notice")).toHaveCount(0);
  await page.getByTitle("New scene").click();
  await page.getByRole("dialog").getByText("Create scene").click();
  await page
    .locator("input[type=file]")
    .last()
    .setInputFiles(
      Object.entries(pair).map(([name, bytes]) => ({
        name,
        mimeType: name.endsWith("json") ? "application/json" : "image/png",
        buffer: Buffer.from(bytes),
      })),
    );
  await expect(frames).toHaveCount(5);
  const rocketFrame = frames.filter({ hasText: "Rocket.png" });
  await rocketFrame.click();
  await expect(frame).toHaveCount(0);
  await rocketFrame.dragTo(page.locator(".viewport"));
  await expect(frame).toHaveValue("Rocket.png");
  expect(errors).toEqual([]);
});
test("ungroup confirms deletion of container tracks only and undoes in one step", async ({
  page,
}) => {
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  await page.keyboard.press("Control+g");
  await page.getByText("Timeline", { exact: true }).click();
  await page.getByLabel("Playhead seconds").fill("1");
  await page.getByLabel("Playhead seconds").press("Tab");
  await page.getByTitle("Keyframe Rotation").click();
  const snapshot = async () => {
    const pending = page.waitForEvent("download");
    await page.getByText("Export JSON").click();
    return JSON.parse(await readFile(await (await pending).path(), "utf8"));
  };
  const before = await snapshot();
  const group = before.items.find((i) => i.group);
  expect(before.clips.some((c) => c.target === group.id)).toBe(true);
  const modal = page.getByRole("dialog");
  await page.getByTitle("Ungroup (Ctrl+Shift+G)").click();
  await expect(modal).toContainText("delete its animation");
  await expect(modal.getByText("Cancel")).toBeFocused();
  await page.screenshot({ path: "test-results/modal.png" });
  await page.keyboard.press("Delete");
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  expect(await snapshot()).toEqual(before);
  await page.keyboard.press("Control+Shift+g");
  await modal.getByText("Ungroup & delete animation").click();
  const after = await snapshot();
  expect(after.items.some((i) => i.group)).toBe(false);
  expect(after.clips.map((c) => c.id)).toEqual(
    before.clips.filter((c) => c.target !== group.id).map((c) => c.id),
  );
  await page.keyboard.press("Control+z");
  expect(await snapshot()).toEqual(before);
});
test("draw and animate vector shapes", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  const save = async () => {
    const pending = page.waitForEvent("download");
    await page.getByTitle("Save project ZIP").click();
    return readFile(await (await pending).path());
  };
  const reopen = async (buffer) => {
    await page.getByTitle("New scene").click();
    await page.getByRole("dialog").getByText("Create scene").click();
    await page.locator("input[type=file]").first().setInputFiles({
      name: "scene.zip",
      mimeType: "application/zip",
      buffer,
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open project" })
      .click();
  };
  await page.getByTitle("Graphics", { exact: true }).click();
  await page.getByText("Star", { exact: false }).last().click();
  const b = await page.locator(".stage").boundingBox();
  await page.mouse.move(b.x + 50, b.y + 50);
  await page.mouse.down();
  await page.mouse.move(b.x + 134, b.y + 130);
  await page.mouse.up();
  await expect(page.getByLabel("Object name")).toHaveValue("Star");
  const fields = await page
    .locator(".graphics :is(input, select)")
    .evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().left),
    );
  expect(fields.length).toBeGreaterThan(5);
  expect(Math.max(...fields) - Math.min(...fields)).toBeLessThan(1);
  const key = await page.getByTitle("Keyframe Width").boundingBox();
  expect(key.x + key.width).toBeLessThan(fields[0]);
  const stroke = page
    .locator(".graphics span")
    .filter({ hasText: /stroke width/i });
  const narrow = await stroke.boundingBox();
  const splitter = await page
    .getByRole("button", { name: "Resize Inspector" })
    .boundingBox();
  const x = splitter.x + splitter.width / 2;
  const y = splitter.y + splitter.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 120, y, { steps: 6 });
  await page.mouse.up();
  const wide = await stroke.boundingBox();
  expect(wide.width).toBeGreaterThan(narrow.width);
  expect(wide.height).toBe(
    (await page.locator(".graphics span").first().boundingBox()).height,
  );
  await page.getByTitle("Keyframe Width").click();
  await page.getByLabel("Playhead seconds").fill("1");
  await page.getByLabel("Playhead seconds").press("Tab");
  await page.getByTitle("Keyframe Width").click();
  await page.getByLabel("Key value").fill("340");
  await page.getByLabel("Key value").press("Tab");
  const data = await save();
  expect(
    JSON.parse(strFromU8(unzipSync(data)["scene.json"])).clips.at(-1).to,
  ).toBe(340);
  await reopen(data);
  await expect(page.getByLabel("Object name")).toHaveValue("Star");
  expect(errors).toEqual([]);
});
test("edit Pixi text on stage and reload", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  const save = async () => {
    const pending = page.waitForEvent("download");
    await page.getByTitle("Save project ZIP").click();
    return readFile(await (await pending).path());
  };
  const reopen = async (buffer) => {
    await page.getByTitle("New scene").click();
    await page.getByRole("dialog").getByText("Create scene").click();
    await page.locator("input[type=file]").first().setInputFiles({
      name: "scene.zip",
      mimeType: "application/zip",
      buffer,
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open project" })
      .click();
  };
  await page.getByTitle("Add text", { exact: true }).click();
  await page.locator(".viewport").dblclick();
  const input = page.getByLabel("Edit on stage");
  await input.fill("Orbit 42");
  await input.press("Enter");
  await expect(page.getByLabel("Content", { exact: true })).toHaveValue(
    "Orbit 42",
  );
  await page.getByLabel("Font family").selectOption("Georgia");
  await reopen(await save());
  await expect(page.getByLabel("Content", { exact: true })).toHaveValue(
    "Orbit 42",
  );
  await expect(page.getByLabel("Font family")).toHaveValue("Georgia");
  expect(errors).toEqual([]);
});
test("Paint Slot bitmap text and portable BMFont pair", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  const save = async () => {
    const pending = page.waitForEvent("download");
    await page.getByTitle("Save project ZIP").click();
    return readFile(await (await pending).path());
  };
  const reopen = async (buffer) => {
    await page.getByTitle("New scene").click();
    await page.getByRole("dialog").getByText("Create scene").click();
    await page.locator("input[type=file]").first().setInputFiles({
      name: "scene.zip",
      mimeType: "application/zip",
      buffer,
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open project" })
      .click();
  };
  await page.getByTitle("Add bitmap text").click();
  const family = page.getByLabel("Font family");
  await expect(family).toHaveValue("paint-slot-display");
  await page.screenshot({ path: "test-results/paint.png" });
  await family.selectOption("paint-slot-compact");
  const zip = await save();
  const files = unzipSync(zip);
  expect(files["fonts/paint-slot-compact.png"]).toBeDefined();
  await reopen(zip);
  await expect(family).toHaveValue("paint-slot-compact");
  await page
    .locator("input[type=file]")
    .last()
    .setInputFiles(
      ["fnt", "png"].map((ext) => {
        const name = "paint-slot-display." + ext;
        return {
          name,
          mimeType: ext === "png" ? "image/png" : "text/plain",
          buffer: Buffer.from(files["fonts/" + name]),
        };
      }),
    );
  await expect(page.locator(".row")).toHaveCount(8);
  await expect(family.locator("option:checked")).toHaveText(
    "Paint Slot Display",
  );
  expect(errors).toEqual([]);
});
test("font library icons, glyph drag and export", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  const save = async () => {
    const pending = page.waitForEvent("download");
    await page.getByTitle("Save project ZIP").click();
    return readFile(await (await pending).path());
  };
  const reopen = async (buffer) => {
    await page.getByTitle("New scene").click();
    await page.getByRole("dialog").getByText("Create scene").click();
    await page.locator("input[type=file]").first().setInputFiles({
      name: "scene.zip",
      mimeType: "application/zip",
      buffer,
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open project" })
      .click();
  };
  await expect(page.locator(".assetBadge.image")).toHaveCount(5);
  await expect(page.locator(".assetBadge.sheet")).toHaveCount(2);
  await expect(page.locator(".assetBadge.font")).toHaveCount(2);
  await page.screenshot({ path: "test-results/library.png" });
  const card = page.getByTitle(
    "Double-click to open bitmap font Paint Slot Display",
  );
  await card.dragTo(page.locator(".viewport"));
  await expect(page.getByLabel("Content", { exact: true })).toHaveValue(
    "12,500",
  );
  await card.dblclick();
  await page.getByPlaceholder("Filter glyphs").fill("A");
  await page
    .getByTitle("Drag character A", { exact: true })
    .dragTo(page.locator(".viewport"));
  await expect(page.getByLabel("Content", { exact: true })).toHaveValue("A");
  await page.getByPlaceholder("Filter glyphs").fill("");
  await page.screenshot({ path: "test-results/glyphs.png" });
  const pending = page.waitForEvent("download");
  await page.getByTitle("Export bitmap font ZIP").click();
  const pair = unzipSync(await readFile(await (await pending).path()));
  expect(Object.keys(pair).sort()).toEqual([
    "paint-slot-display.fnt",
    "paint-slot-display.png",
  ]);
  await page.getByText("‹ All assets").click();
  await expect(card).toBeVisible();
  expect(errors).toEqual([]);
});
test("animated sprites, custom clips and frame keys", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  const save = async () => {
    const pending = page.waitForEvent("download");
    await page.getByTitle("Save project ZIP").click();
    return readFile(await (await pending).path());
  };
  const reopen = async (buffer) => {
    await page.getByTitle("New scene").click();
    await page.getByRole("dialog").getByText("Create scene").click();
    await page.locator("input[type=file]").first().setInputFiles({
      name: "scene.zip",
      mimeType: "application/zip",
      buffer,
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open project" })
      .click();
  };
  await page.getByTitle("Double-click to open atlas Orbit FX").dblclick();
  await page.getByLabel("Add animation", { exact: true }).selectOption("Coin");
  await expect(page.locator(".strip button")).toHaveCount(12);
  await page.getByLabel("Animation", { exact: true }).selectOption("Portal");
  await page.getByTitle("Next frame", { exact: true }).click();
  await expect(page.locator(".strip button.active")).toHaveAttribute(
    "title",
    "Portal_02.png",
  );
  await page.getByTitle("Preview animation").click();
  await expect(page.locator(".strip button.active")).not.toHaveAttribute(
    "title",
    "Portal_02.png",
  );
  await page.getByTitle("Preview animation").click();
  await expect(page.getByLabel("Auto Play")).not.toBeChecked();
  await page.getByTitle("Reset animation").click();
  await page.getByLabel("Auto Play").check();
  await page.screenshot({ path: "test-results/anim.png" });
  const tiles = page.locator(".frameTile");
  await tiles.nth(0).click({ modifiers: ["Control"] });
  await tiles.nth(3).click({ modifiers: ["Shift"] });
  await tiles.nth(3).click({ button: "right" });
  await page.getByLabel("Animation name").fill("Spin");
  await page.getByText("Create animation", { exact: true }).click();
  const strip = page.locator(".strip button");
  await expect(strip).toHaveCount(4);
  await strip.first().dragTo(strip.last());
  await expect(strip.last()).toHaveAttribute("title", "Coin_01.png");
  await page.getByText("Timeline", { exact: true }).click();
  await page.getByLabel("Playhead seconds").fill("0.5");
  await page.getByLabel("Playhead seconds").press("Tab");
  await page.getByTitle("Add animation key").click();
  await page.getByLabel("Key animation").selectOption("Flame");
  await page.getByLabel("Clip playback").selectOption("once");
  await page.getByLabel("Clip speed").fill("2");
  await page.getByText("Save key").click();
  await page.getByLabel("Playhead seconds").fill("1.25");
  await page.getByLabel("Playhead seconds").press("Tab");
  await expect(page.getByText("Flame · Flame_12.png")).toBeVisible();
  await page.getByTitle("Edit animation key 0.5").click();
  await expect(page.getByLabel("Clip speed")).toHaveValue("2");
  await page.getByLabel("Clip playback").selectOption("pingPong");
  await page.getByText("Save key").click();
  await page.getByLabel("Playhead seconds").fill("1.25");
  await page.getByLabel("Playhead seconds").press("Tab");
  await expect(page.getByText("Flame · Flame_05.png")).toBeVisible();
  await page.getByLabel("Playhead seconds").fill("0.5");
  await page.getByLabel("Playhead seconds").press("Tab");
  await page.getByTitle("Add frame key").click();
  await page
    .getByLabel("Key frame", { exact: true })
    .selectOption({ index: 3 });
  await page.getByText("Save key").click();
  await expect(page.getByText("Flame · Flame_03.png")).toBeVisible();
  const zip = await save();
  const files = unzipSync(zip);
  expect(
    JSON.parse(strFromU8(files["assets/orbit-fx.json"])).animations.Spin[3],
  ).toBe("Coin_01.png");
  expect(
    JSON.parse(strFromU8(files["scene.json"])).assets.some((a) => a.animations),
  ).toBe(false);
  await reopen(zip);
  await expect(page.getByLabel("Animation", { exact: true })).toHaveValue(
    "Spin",
  );
  expect(errors).toEqual([]);
});

test("scrub the sample warp sequence in both directions", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  await page.locator(".row .name").filter({ hasText: "Warp Gate" }).click();
  await page.getByText("Timeline", { exact: true }).click();
  const seconds = page.getByLabel("Playhead seconds");
  for (const [time, name] of [
    ["1", "Sparkle"],
    ["1.5", "Portal"],
    ["0", "Coin"],
  ]) {
    await seconds.fill(time);
    await seconds.press("Tab");
    await expect(page.getByText(name + " · " + name + "_01.png")).toBeVisible();
  }
  expect(errors).toEqual([]);

  const at = async (t) => {
    await seconds.fill(String(t));
    await seconds.press("Tab");
  };
  const save = () => page.getByText("Save key", { exact: true }).click();
  await at(0.25);
  await page.locator(".keyActions").getByText("+ Speed").click();
  await page.getByLabel("Key speed").fill("2");
  await save();
  await at(0.5);
  await expect(page.getByText("Coin · Coin_10.png")).toBeVisible();
  await page.getByTitle("Add frame key").click();
  await page.getByTitle("Hold frame 5").click();
  await save();
  await at(0.75);
  await expect(page.getByText("Coin · Coin_05.png")).toBeVisible();
  await page.getByTitle("Add frame key").click();
  await page
    .getByLabel("Key frame", { exact: true })
    .selectOption({ index: 0 });
  await save();
  await at(0.875);
  await expect(page.getByText("Coin · Coin_08.png")).toBeVisible();
  await page
    .getByTitle("Edit speed key 1", { exact: true })
    .click({ button: "right" });
  await page.getByText("Delete key").click();
  await expect(
    page.getByTitle("Edit animation key 1", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByTitle("Edit speed key 1", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByLabel("Scrub animation", { exact: true })
    .dblclick({ position: { x: 30, y: 15 } });
  await page.getByLabel("Key animation").selectOption("Flame");
  await save();

  await expect(
    page.locator(".fxBlock").filter({ hasText: "Flame" }),
  ).toHaveCount(1);
  await page.getByTitle("Edit frame key 0.5").click();
  await page.getByRole("dialog").getByText("Duplicate").click();
  await save();
  const copy = page.getByTitle("Edit frame key 0.6", { exact: true });
  await expect(copy).toBeVisible();
  const box = await copy.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 65, box.y + box.height / 2, {
    steps: 5,
  });
  await page.mouse.up();
  await expect(copy).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const moved = page.locator(".fx .keypoint.picked");
  await expect(moved).toHaveCount(1);
  await moved.press("Delete");
  await expect(page.locator('[title^="Edit frame key"]')).toHaveCount(2);
  await page.screenshot({ path: "test-results/sequence.png" });
  expect(errors).toEqual([]);
});

test("play once or keep only looping animations running", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  await page.locator(".row .name").filter({ hasText: "Warp Gate" }).click();
  await page.getByText("Timeline", { exact: true }).click();
  const seconds = page.getByLabel("Playhead seconds");

  const once = page.getByTitle("Play / Pause timeline");
  const forever = page.getByTitle("Play continuously / Pause");
  const stop = page.getByTitle("Stop", { exact: true });
  const clock = page.locator(".transport code");
  const nearEnd = async () => {
    await seconds.fill("2.35");
    await seconds.press("Tab");
  };
  await nearEnd();
  await once.click();
  await expect(clock).toHaveText("2.50 s");
  await expect(once).toHaveAttribute("aria-pressed", "false");
  await forever.click();
  await expect(forever).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(async () => parseFloat(await clock.innerText()))
    .toBeGreaterThan(3);
  const frame = page.locator(".strip button.active");
  await expect(frame).not.toHaveAttribute(
    "title",
    await frame.getAttribute("title"),
  );
  await forever.click();
  const paused = await clock.innerText();
  await page.keyboard.press("Space");
  await expect(clock).not.toHaveText(paused);
  await stop.click();
  await expect(clock).toHaveText("0.00 s");
  await page.getByRole("checkbox", { name: /^loop$/i }).uncheck();
  await nearEnd();
  await forever.click();
  await expect
    .poll(async () => parseFloat(await clock.innerText()))
    .toBeGreaterThan(3);
  await expect(frame).toHaveAttribute("title", "Portal_12.png");
  await stop.click();
  expect(errors).toEqual([]);
});

test("Spine import, animation keys and portable projects", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  const save = async () => {
    const pending = page.waitForEvent("download");
    await page.getByTitle("Save project ZIP").click();
    return readFile(await (await pending).path());
  };
  const reopen = async (buffer) => {
    await page.getByTitle("New scene").click();
    await page.getByRole("dialog").getByText("Create scene").click();
    await page.locator("input[type=file]").first().setInputFiles({
      name: "scene.zip",
      mimeType: "application/zip",
      buffer,
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open project" })
      .click();
  };

  const input = page.locator("input[type=file]").last();
  const folder = process.env.SPINE_FIXTURE;
  if (folder) {
    await input.setInputFiles(
      ["star.json", "star.atlas", "star.png"].map(
        (name) => folder + "/star/runtime/" + name,
      ),
    );
  } else {
    const skeleton = {
      skeleton: { spine: "4.2.43" },
      bones: [{ name: "root" }],
      slots: [{ name: "badge", bone: "root", attachment: "badge" }],
      skins: ["default", "blue"].map((name) => ({
        name,
        attachments: { badge: { badge: { width: 140, height: 140 } } },
      })),
      animations: {
        idle: {
          bones: { root: { rotate: [{ value: 0 }, { time: 1, value: 45 }] } },
        },
        match: {
          bones: { root: { rotate: [{ value: 45 }, { time: 1, value: 0 }] } },
        },
      },
    };
    const png = await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = c.height = 32;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "orange";
      ctx.fillRect(0, 0, 32, 32);
      return c.toDataURL().split(",")[1];
    });
    await input.setInputFiles([
      {
        name: "star.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(skeleton)),
      },
      {
        name: "star.atlas",
        mimeType: "text/plain",
        buffer: Buffer.from(
          "star.png\nsize:32,32\nfilter:Linear,Linear\nbadge\nbounds:0,0,32,32\n",
        ),
      },
      {
        name: "star.png",
        mimeType: "image/png",
        buffer: Buffer.from(png, "base64"),
      },
    ]);
  }
  const anim = page.getByLabel("Spine animation", { exact: true });
  await expect(anim).toHaveValue("idle");
  await expect(page.locator(".assetBadge.spine")).toHaveCount(1);
  const slider = page.getByLabel("Spine preview time");
  await slider.press("End");
  await expect(page.locator(".bounds")).toBeVisible();
  expect(Number(await slider.inputValue())).toBeCloseTo(
    Number(await slider.getAttribute("max")),
    2,
  );
  const stage = await page.locator(".stage").boundingBox();
  const clickScene = (x, y) =>
    page.mouse.click(
      stage.x + (stage.width * x) / 1280,
      stage.y + (stage.height * y) / 720,
    );
  await clickScene(1080, 612);
  await expect(page.getByLabel("Object name")).toHaveValue("Moon");
  await clickScene(640, 360);
  await expect(anim).toHaveValue("idle");
  await page.getByTitle("Preview Spine").click();
  await page.getByTitle("Reset Spine").click();
  await page.getByLabel("Debug bones & bounds").check();
  await page.getByLabel("Debug bones & bounds").uncheck();
  await page.getByText("Timeline", { exact: true }).click();
  await page.getByLabel("Playhead seconds").fill("0.5");
  await page.getByLabel("Playhead seconds").press("Tab");
  await page.getByTitle("Add animation key").click();
  await page.getByLabel("Key animation").selectOption("match");
  await page.getByLabel("Clip playback").selectOption("yoyo");
  await page.getByLabel("Clip speed").fill("2");
  await page.getByText("Save key").click();
  await page.getByTitle("Add skin key").click();
  if (!folder) await page.getByLabel("Key skin").selectOption("blue");
  await page.getByText("Save key").click();
  await page.getByLabel("Playhead seconds").fill("0.6");
  await page.getByLabel("Playhead seconds").press("Tab");
  await page.getByTitle("Add speed key").click();
  await page.getByLabel("Key speed").fill("1.5");
  await page.getByText("Save key").click();
  await page.getByLabel("Playhead seconds").fill("0.6");
  await page.getByLabel("Playhead seconds").press("Tab");
  await page.screenshot({ path: "test-results/spine.png" });
  const zip = await save();
  expect(
    Object.keys(unzipSync(zip)).filter((k) => k.startsWith("spine/")),
  ).toHaveLength(3);
  await reopen(zip);
  await expect(anim).toHaveValue("idle");
  if (folder) {
    await input.setInputFiles(
      ["moon.skel", "symbols.atlas", "symbols.png", "symbols_2.png"].map(
        (name) => folder + "/runtime/" + name,
      ),
    );
    await expect(page.locator(".assetBadge.spine")).toHaveCount(2);
    const binary = await save();
    expect(
      Object.keys(unzipSync(binary)).filter((k) => k.startsWith("spine/")),
    ).toHaveLength(7);
    await reopen(binary);
    await expect(page.locator(".assetBadge.spine")).toHaveCount(2);
  }
  const entry = await openRuntime(page, unzipSync(zip));
  const samples = await page.evaluate(async (file) => {
    const { loadScene } = await import("./" + file);
    const view = await loadScene("scene.json");
    const actor = view.nodes.get(view.scene.items.at(-1).id).children[0];
    const result = [0, 0.6, 0.2, 2.5].map((t) => {
      view.seek(t);
      const track = actor.state.getCurrent(0);
      return [
        track.animation.name,
        +track.trackTime.toFixed(2),
        actor.skeleton.skin.name,
      ];
    });
    view.destroy();
    return result;
  }, entry.fileName);
  expect(samples).toEqual([
    ["idle", 0, "default"],
    ["match", 0.2, folder ? "default" : "blue"],
    ["idle", 0.2, "default"],
    ["match", 0, folder ? "default" : "blue"],
  ]);
  expect(errors).toEqual([]);
});
test("standalone player reads named scenes and shared resources from an Orbit folder", async ({
  page,
}) => {
  const root = "example-projects/space-example/";
  const name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const path of JSON.parse(data[name].toString()).files)
    data[path] = await readFile(root + path);
  const entry = await openRuntime(page, data);
  const result = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const names = [];
    for (const index of [undefined, 1, 2]) {
      const view = await loadProjectScene("demo.project.orbit", index);
      view.seek(1);
      names.push(view.scene.name);
      view.destroy();
    }
    return names;
  }, entry.fileName);
  expect(result).toEqual([
    "Lunar Drift",
    "Spine Boy Walk",
    "Spine Boy Playground",
  ]);
});
async function openRuntime(page, data) {
  // Run the exported scene in an empty document with only the runtime bundle.
  const result = await build({
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      lib: { entry: "tests/runtime-entry.ts", formats: ["es"] },
    },
  });
  const chunks = (Array.isArray(result) ? result[0] : result).output;
  const entry = chunks.find((c) => c.isEntry);
  await page.route("http://localhost/player/**", (route) => {
    const key = decodeURIComponent(
      new URL(route.request().url()).pathname.slice("/player/".length),
    );
    if (!key)
      return route.fulfill({
        contentType: "text/html",
        body: "<!doctype html><body></body>",
      });
    if (data[key])
      return route.fulfill({
        body: Buffer.from(data[key]),
        contentType: key.endsWith(".png") ? "image/png" : "application/json",
      });
    return route.fulfill({
      contentType: "text/javascript",
      body: chunks.find((c) => c.fileName === key).code,
    });
  });
  await page.goto("http://localhost/player/");

  return entry;
}

test("drag a Spine Boy end key and auto-key the midpoint", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();

  await page.getByLabel("Active scene").selectOption("1");
  await expect(page.getByLabel("Spine animation")).toHaveValue("walk");
  await page.getByText("Timeline", { exact: true }).click();
  const at = async (t) => {
    const input = page.getByLabel("Playhead seconds");
    await input.fill(String(t));
    await input.press("Tab");
  };
  const drag = async (dx, dy) => {
    const box = await page.locator(".bounds").boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 5 });
    await page.mouse.up();
  };
  const key = page.getByLabel("Key value");
  await page.getByLabel("Position X key 3").click();
  await page.getByLabel("Incoming ease").selectOption("sine.inOut");
  await drag(-90, 24);
  await expect(page.getByLabel("Key time")).toHaveValue("3");
  await expect(page.getByLabel("Incoming ease")).toHaveValue("sine.inOut");
  const end = Number(await key.inputValue());
  expect(end).toBeLessThan(1000);
  await expect(page.getByLabel("Position Y key 3")).toHaveCount(0);
  await page.getByLabel("Position X key 0").click();
  await expect(key).toHaveValue("200");
  await page.getByLabel("Position X key 3").click();
  await expect(key).toHaveValue(String(end));
  await at(1.5);
  await page.getByTitle("Auto Key", { exact: false }).click();
  await drag(40, -30);
  await expect(page.getByLabel("Position X key 1.5")).toBeVisible();
  await expect(page.getByLabel("Position Y key 1.5")).toBeVisible();
  await page.screenshot({ path: "test-results/walk.png" });
  await page.getByTitle("Undo").click();
  await expect(page.getByLabel("Position X key 1.5")).toHaveCount(0);
  await expect(page.getByLabel("Position Y key 1.5")).toHaveCount(0);
  await page.getByTitle("Redo").click();
  await expect(page.getByLabel("Position X key 1.5")).toBeVisible();
  expect(errors).toEqual([]);
});

test("sound clips use the right sprite, stop and survive reload", async ({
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
  await page.addInitScript(() => {
    window.cues = [];
    const proto = AudioBufferSourceNode.prototype;
    const start = proto.start,
      stop = proto.stop;
    proto.start = function (...args) {
      if (this.buffer?.duration > 1.9) {
        this.log = {
          args,
          loop: this.loop,
          from: this.loopStart,
          to: this.loopEnd,
          speed: this.playbackRate.value,
          peak: Math.max(...this.buffer.getChannelData(0).slice(0, 1024)),
          stopped: false,
        };
        window.cues.push(this.log);
      }
      return start.apply(this, args);
    };
    proto.stop = function (...args) {
      if (this.log) this.log.stopped = true;
      return stop.apply(this, args);
    };
  });
  await page.goto("http://localhost/");
  await openExample(page);
  await expect(page.locator(".bounds")).toBeVisible();
  const save = async () => {
    const pending = page.waitForEvent("download");
    await page.getByTitle("Save project ZIP").click();
    return readFile(await (await pending).path());
  };
  const reopen = async (buffer) => {
    await page.getByTitle("New scene").click();
    await page.getByRole("dialog").getByText("Create scene").click();
    await page.locator("input[type=file]").first().setInputFiles({
      name: "scene.zip",
      mimeType: "application/zip",
      buffer,
    });
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open project" })
      .click();
  };

  const events = () => page.evaluate(() => window.cues);
  await expect(page.getByText("Orbit SFX")).toHaveCount(0);
  await page
    .locator("input[type=file]")
    .last()
    .setInputFiles([
      "example-projects/space-example/audio/orbit.wav",
      "example-projects/space-example/audio/orbit.json",
    ]);
  await expect(page.locator(".soundRegion")).toHaveCount(4);
  await page.getByText("‹ All assets").click();
  await page
    .getByTitle("Double-click to open audio sprite orbit.wav")
    .dblclick();
  await page.getByLabel("Filter sounds").fill("port");
  await expect(page.locator(".soundRegion")).toHaveCount(1);
  const portal = page.getByTitle("Drag sound Portal");
  await portal.click();
  await expect(portal).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".stage .soundMarker")).toHaveCount(0);
  await portal.dragTo(page.locator(".viewport"));
  await page.getByText("Timeline", { exact: true }).click();
  await page.getByTitle("Edit sound Portal").click();
  await expect(page.getByLabel("Audio sprite")).toHaveValue("Portal");
  await expect(
    page.getByRole("checkbox", { name: "Loop", exact: true }),
  ).toBeChecked();
  await page.getByLabel("Sound start").fill("0.5");
  await page.getByLabel("Sound speed").fill("2");
  await page.getByText("Save clip").click();
  const markers = page.locator(".stage .soundMarker");
  await expect(markers).toHaveCount(1);
  await markers.first().click();
  const inspector = page.locator(".soundInspector");
  await expect(inspector.getByLabel("Audio sprite")).toHaveValue("Portal");
  await inspector.getByLabel("Sound speed").fill("1.5");
  await inspector.getByLabel("Sound speed").press("Tab");
  await expect(page.locator(".audioBlock")).toContainText("1.5×");
  await page.getByTitle("Undo").click();
  await expect(inspector.getByLabel("Sound speed")).toHaveValue("2");
  await inspector.getByRole("checkbox", { name: "Mute" }).check();
  await expect(markers.first()).toHaveClass(/muted/);
  await inspector.getByRole("checkbox", { name: "Mute" }).uncheck();
  await inspector.getByText("Show in Timeline").click();
  const clock = page.getByLabel("Playhead seconds");
  await clock.fill("0.6");
  await clock.press("Tab");
  expect(await events()).toHaveLength(0);
  const play = page.getByTitle("Play / Pause timeline");
  await play.click();
  await expect.poll(async () => (await events()).length).toBe(1);
  await expect(markers).toHaveCount(0);
  await play.click();
  const [cue] = await events();
  expect(cue.args[1]).toBeCloseTo(1.7, 3);
  expect(cue).toMatchObject({
    speed: 2,
    from: 1.5,
    to: 2,
    loop: true,
    stopped: true,
  });
  expect(cue.peak).toBeGreaterThan(0.01);
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByTitle("Stop", { exact: true }).click();
  await expect.poll(async () => (await events()).at(-1).stopped).toBe(true);
  await expect(markers).toHaveCount(1);
  await page.getByTitle("Edit sound Portal").click();
  await page.getByLabel("Audio sprite").selectOption("Coin");
  await page.getByText("Save clip").click();
  await page.locator(".bottom").getByText("Project", { exact: true }).click();
  await page
    .locator("input[type=file]")
    .last()
    .setInputFiles("example-projects/space-example/audio/orbit.wav");
  await page.getByText("Save clip").click();
  await expect(page.locator(".audioBlock")).toHaveCount(2);
  await page.getByTitle("Mute clip", { exact: true }).last().click();
  const zip = await save(),
    data = unzipSync(zip);
  expect(Object.keys(data).filter((k) => k.startsWith("audio/"))).toHaveLength(
    3,
  );
  const doc = JSON.parse(strFromU8(data["scene.json"]));
  expect(doc.sounds[0].regions).toBeUndefined();
  expect(doc.audioClips[1].muted).toBe(true);
  await reopen(zip);
  await expect(page.locator(".soundTile")).toHaveCount(2);
  await page.getByText("Timeline", { exact: true }).click();
  await expect(page.getByTitle("Edit sound Coin")).toBeVisible();
  await expect(markers).toHaveCount(1);
  await expect(markers).toHaveText("2");
  await markers.first().click();
  await expect(inspector.getByLabel("Audio sprite")).toHaveValue("Coin");
  await page.screenshot({ path: "test-results/sound.png" });
  const block = page.getByTitle("Edit sound Coin");
  const box = await block.boundingBox();
  await page.mouse.move(box.x + 6, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 70, box.y + 10, { steps: 4 });
  await page.mouse.up();
  await block.click();
  expect(
    Number(await page.getByLabel("Sound start").inputValue()),
  ).toBeGreaterThan(0.5);
  await page.getByText("Delete clip").click();
  await expect(block).toHaveCount(0);
  await page.getByTitle("Undo").click();
  await expect(block).toHaveCount(1);
  await page.getByTitle("New scene").click();
  await page.getByRole("dialog").getByText("Create scene").click();
  await page.getByText("Timeline", { exact: true }).click();
  await clock.fill("1.25");
  await clock.press("Tab");
  const audioFile = await readFile(
    "example-projects/space-example/audio/orbit.wav",
  );
  await page
    .locator("input[type=file]")
    .last()
    .setInputFiles([
      { name: "music.wav", mimeType: "audio/wav", buffer: audioFile },
      {
        name: "music.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify({ sprite: { Pulse: [300, 400] } })),
      },
    ]);
  const pulse = page.getByTitle("Drag sound Pulse");
  await pulse.dragTo(page.locator(".viewport"));
  await expect(page.getByLabel("Sound start")).toHaveValue("1.25");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await pulse.dragTo(page.locator(".viewport"));
  await expect(markers).toHaveCount(1);
  await expect(markers).toHaveText("2");
  const instance = inspector.getByLabel("Sound instance");
  await expect(instance.locator("option")).toHaveCount(2);
  await inspector.getByLabel("Sound start").fill("2.25");
  await inspector.getByLabel("Sound start").press("Tab");
  await instance.selectOption({ index: 0 });
  await expect(inspector.getByLabel("Sound start")).toHaveValue("1.25");
  await instance.selectOption({ index: 1 });
  await expect(inspector.getByLabel("Sound start")).toHaveValue("2.25");
  await inspector.getByText("Delete clip").click();
  await expect(markers).toHaveText("1");
  await expect(page.getByTitle("Edit sound Pulse")).toBeVisible();
  await page.getByTitle("Stop", { exact: true }).click();
  await play.click();
  await expect
    .poll(async () => (await events()).at(-1).args[1])
    .toBeCloseTo(0.3);
  const last = (await events()).at(-1);
  expect(last.args[2]).toBeCloseTo(0.4);
  await page.getByTitle("Stop", { exact: true }).click();
  await page.locator(".bottom").getByText("Project", { exact: true }).click();
  await page
    .locator("input[type=file]")
    .last()
    .setInputFiles("example-projects/space-example/audio/orbit.wav");
  await page.getByText("Cancel", { exact: true }).click();
  const single = page.getByTitle("Drag sound orbit.wav");
  for (let i = 0; i < 5; i++) await single.dragTo(page.locator(".viewport"));
  await expect(markers).toHaveCount(1);
  await expect(markers).toHaveText("6");
  const repeated = JSON.parse(strFromU8(unzipSync(await save())["scene.json"]));
  expect(repeated.sounds).toHaveLength(2);
  expect(new Set(repeated.audioClips.map((c) => c.id)).size).toBe(6);
  await page.screenshot({ path: "test-results/instances.png" });
  const entry = await openRuntime(page, data);
  const audio = await page.evaluate(async (file) => {
    const { loadScene } = await import("./" + file);
    const view = await loadScene("scene.json");
    view.seek(0.6);
    await view.play();
    view.pause();
    view.destroy();
    return window.cues;
  }, entry.fileName);
  expect(audio).toHaveLength(1);
  expect(audio[0].args[1]).toBeCloseTo(0.7, 1);
  expect(audio[0].args[2]).toBeCloseTo(0.3, 1);
  expect(errors).toEqual([]);
});

test("standalone motion lab seeks forward and backward without drift", async ({
  page,
}) => {
  const root = "example-projects/motion-lab/";
  const name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const path of JSON.parse(data[name].toString()).files)
    data[path] = await readFile(root + path);
  const entry = await openRuntime(page, data);
  const positions = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const view = await loadProjectScene("demo.project.orbit");
    if (view.getAsset("rocket") !== view.sprites.get("Scout").texture)
      throw Error("Incorrect texture alias");
    const result = [0, 4, 8, 4].map((t) => {
      view.seek(t);
      return Math.round(view.sprites.get("Scout").x);
    });
    view.destroy();
    return result;
  }, entry.fileName);
  expect(positions).toEqual([135, 1055, 135, 1055]);
});

test("standalone ropes track the same path on backward and forward seeks", async ({
  page,
}) => {
  const root = "example-projects/particle-tail/";
  const name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const path of JSON.parse(data[name].toString()).files)
    data[path] = await readFile(root + path);
  const entry = await openRuntime(page, data);
  const result = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const view = await loadProjectScene("demo.project.orbit");
    const mesh = view.nodes.get("Rainbow Rope"),
      head = view.nodes.get("Flight");
    const samples = [0, 2, 4, 2].map((t) => {
      view.seek(t);
      const last = mesh.geometry.points.at(-1);
      return [
        mesh.visible,
        Math.round(last.x + mesh.x - head.x),
        Math.round(last.y + mesh.y - head.y),
        Math.round(last.x),
      ];
    });
    view.destroy();
    return samples;
  }, entry.fileName);
  expect(result[0][0]).toBe(false);
  for (const row of result.slice(1))
    expect(row.slice(0, 3)).toEqual([true, 0, 0]);
  expect(result[1]).toEqual(result[3]);
  expect(result[1][3]).toBeGreaterThan(500);
});

test("infinite yoyo motion continues past finite tracks", async ({ page }) => {
  const root = "example-projects/motion-lab/";
  const name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const path of JSON.parse(data[name].toString()).files)
    data[path] = await readFile(root + path);
  const scene = JSON.parse(data["scenes/orbit.scene.orbit"].toString());
  scene.items.find((i) => i.id === "Scout").motion.repeat = -1;
  data["scenes/orbit.scene.orbit"] = JSON.stringify(scene);
  const entry = await openRuntime(page, data);
  const samples = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const view = await loadProjectScene("demo.project.orbit");
    const values = [4, 8, 12, 16, 20].map((t) => {
      view.timeline.time(t, false);
      return Math.round(view.sprites.get("Scout").x);
    });
    view.destroy();
    return values;
  }, entry.fileName);
  expect(samples).toEqual([1055, 135, 1055, 135, 1055]);
});

test("Camera Lab follows the target within bounds on forward and backward seeks", async ({
  page,
}) => {
  const root = "example-projects/camera-lab/";
  const name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const path of JSON.parse(data[name].toString()).files)
    data[path] = await readFile(root + path);
  const entry = await openRuntime(page, data);
  const frames = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const view = await loadProjectScene("demo.project.orbit");
    const result = [0, 4, 8, 4].map((t) => {
      view.seek(t);
      return [
        Math.round(view.container.x) + 0,
        view.container.scale.x,
        Math.round(view.sprites.get("Scout").x),
      ];
    });
    view.destroy();
    return result;
  }, entry.fileName);
  expect(frames).toEqual([
    [0, 2, 135],
    [-1280, 2, 1055],
    [0, 2, 135],
    [-1280, 2, 1055],
  ]);
});
test("Studio camera frame, undo and scene JSON", async ({ page }) => {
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
    .setInputFiles("example-projects/camera-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  await page.getByTitle("Show scene", { exact: true }).click();
  const frame = page.locator(".cameraFrame");
  await expect(frame.locator(".corner")).toHaveCount(0);
  await expect(frame).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await frame.getByTitle("Select camera · Camera").click();
  await expect(frame.locator(".corner")).toHaveCount(4);
  await expect(frame).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(frame.locator(".marker")).toHaveAccessibleName(/2×/);
  const zoom = page.getByRole("spinbutton", { name: "Zoom", exact: true });
  await zoom.fill("3");
  await zoom.press("Tab");
  await expect(frame.locator(".marker")).toHaveAccessibleName(/3×/);
  await page.getByTitle("Play / Pause timeline").click();
  await expect(frame).toHaveCount(0);
  await page.getByTitle("Stop", { exact: true }).click();
  await page.getByText("Remove camera", { exact: true }).click();
  await expect(frame).toHaveCount(0);
  await page.getByTitle("Undo", { exact: true }).click();
  await expect(frame.locator(".marker")).toHaveAccessibleName(/3×/);
  const download = page.waitForEvent("download");
  await page.getByText("Export JSON").click();
  const saved = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(saved.camera).toBeUndefined();
  expect(
    saved.items
      .find((i) => i.id === saved.activeCamera)
      .nativeComponents.find((c) => c.type === "orbit.camera").properties,
  ).toMatchObject({ target: "Scout", zoom: 3, offsetX: 60 });
  await page.getByTitle("Show scene", { exact: true }).click();
  await page.getByRole("button", { name: "Add camera", exact: true }).click();
  await expect(frame).toHaveCount(2);
  const corner = page.getByTitle("Resize camera 1", { exact: true });
  const box = await corner.boundingBox();
  await page.mouse.move(box.x + 13, box.y + 13);
  await page.mouse.down();
  await page.mouse.move(box.x + 65, box.y + 39, { steps: 4 });
  await page.mouse.up();
  await expect(zoom).not.toHaveValue("1");
  await page.getByTitle("Undo", { exact: true }).click();
  await expect(zoom).toHaveValue("1");
  await page.getByLabel("Active scene").selectOption("1");
  await page.getByRole("button", { name: "Console", exact: true }).click();
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  await expect(page.locator(".console")).toContainText("Dolly active", {
    timeout: 12000,
  });
  await page.getByTitle("Stop", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("camera switching, path playback and zoom overrides in runtime", async ({
  page,
}) => {
  const root = "example-projects/camera-lab/";
  const name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const path of JSON.parse(data[name].toString()).files)
    data[path] = await readFile(root + path);
  const entry = await openRuntime(page, data);
  const result = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const v = await loadProjectScene("demo.project.orbit", 1);
    const id = v.getActiveCamera();
    v.setActiveCamera("dolly");
    v.setCameraZoom(2.5);
    const xs = [0, 4, 0].map((t) => {
      v.seek(t);
      return Math.round(v.container.x);
    });
    v.setActiveCamera("tracking");
    const zoom = v.container.scale.x;
    v.destroy();
    return { id, xs, zoom };
  }, entry.fileName);
  expect(result).toEqual({ id: "tracking", xs: [-210, -1710, -210], zoom: 2 });
});

test("paint atlas tiles, select cells, undo and render the exported map", async ({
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
  await openExample(page);
  await page.getByTitle("Add Tilemap", { exact: true }).click();
  const modal = page.getByRole("dialog");
  const create = modal.getByRole("button", { name: "Create", exact: true });
  await expect(create).toBeDisabled();
  await modal
    .getByRole("combobox", { name: "Tileset", exact: true })
    .selectOption({ label: "Space Kit" });
  await expect(modal.locator("canvas")).toHaveCount(6);
  await modal.getByLabel("Tilemap name").fill("Ground");
  await modal.getByLabel("Tile height (px)").fill("24");
  await create.click();
  const surface = page.getByLabel("Tile painting surface");
  await expect(surface).toBeVisible();
  await expect(page.locator(".palette canvas")).toHaveCount(6);
  const box = await surface.boundingBox();
  const unit = box.width / 40;
  const vertical = unit * 0.75;
  async function drag(x, y, u, v) {
    await page.mouse.move(
      box.x + (x + 0.5) * unit,
      box.y + (y + 0.5) * vertical,
    );
    await page.mouse.down();
    await page.mouse.move(
      box.x + (u + 0.5) * unit,
      box.y + (v + 0.5) * vertical,
      {
        steps: 3,
      },
    );
    await page.mouse.up();
  }
  const tool = (name) =>
    page.locator(".tools").getByRole("button", { name, exact: true }).click();
  await drag(1, 1, 6, 1);
  await tool("Select");
  await drag(1, 1, 2, 1);
  await tool("Clear cells");
  await tool("Deselect");
  await tool("Tile grid");
  await expect(surface.locator("pattern")).toHaveCount(0);
  await tool("Rectangle");
  await drag(3, 3, 5, 5);
  await page.getByTitle("Undo", { exact: true }).click();
  await tool("Eraser");
  await drag(3, 1, 3, 1);
  const pending = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const data = unzipSync(await readFile(await (await pending).path()));
  const item = JSON.parse(strFromU8(data["scene.json"])).items.at(-1);
  expect(item.name).toBe("Ground");
  expect(item.tilemap.cells.flatMap((x, i) => (x === null ? [] : [i]))).toEqual(
    [44, 45, 46],
  );
  const entry = await openRuntime(page, data);
  const tiles = await page.evaluate(async (file) => {
    const { loadScene } = await import("./" + file);
    const view = await loadScene("scene.json");
    const children = view.nodes.get(view.scene.items.at(-1).id).children;
    const result = children.map((n) => [n.x, n.y, n.width, n.height]);
    view.destroy();
    return result;
  }, entry.fileName);
  expect(tiles).toEqual([
    [128, 24, 32, 24],
    [160, 24, 32, 24],
    [192, 24, 32, 24],
  ]);
  expect(errors).toEqual([]);
});

test("valley tile layers track camera without drift", async ({ page }) => {
  const root = "example-projects/tilemap-lab/",
    name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const file of JSON.parse(data[name].toString()).files)
    data[file] = await readFile(root + file);
  const entry = await openRuntime(page, data);
  const frames = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const view = await loadProjectScene("demo.project.orbit");
    const result = [0, 10, 20, 10].map((t) => {
      view.seek(t);
      return ["Summits", "Terrain", "Foreground"].map(
        (id) =>
          Math.round(view.nodes.get(id).children[0].getGlobalPosition().x) + 0,
      );
    });
    view.destroy();
    return result;
  }, entry.fileName);
  const displacement = frames.map((row) => row.map((x, i) => x - frames[0][i]));
  expect(displacement).toEqual([
    [0, 0, 0],
    [-160, -640, -768],
    [0, 0, 0],
    [-160, -640, -768],
  ]);
});

test("Physics Lab seeks, lands, passes one-way tiles and detects sensors", async ({
  page,
}) => {
  const root = "example-projects/physics-lab/",
    name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const f of JSON.parse(data[name].toString()).files)
    data[f] = await readFile(root + f);
  const entry = await openRuntime(page, data);
  const result = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const v = await loadProjectScene("demo.project.orbit");
    const y = (id) => Math.round(v.nodes.get(id).y);
    v.seek(1.5);
    const values = ["Ground", "Landing", "Jump", "Pit"].map(y);
    const contacts = v.getContacts().flatMap((c) => [c.a.kind, c.b.kind]);
    v.seek(0.1);
    const reset = y("Ground");
    v.seek(1.5);
    const again = y("Ground");
    v.stop();
    const start = y("Ground");
    v.destroy();
    return { values, contacts, reset, again, start };
  }, entry.fileName);
  expect(result.values.slice(0, 3)).toEqual([244, 148, 148]);
  expect(result.values[3]).toBeGreaterThan(352);
  expect(result.contacts).toEqual(
    expect.arrayContaining(["Trigger", "Hazard", "One-way"]),
  );
  expect(result.reset).toBeLessThan(60);
  expect(result.again).toBe(244);
  expect(result.start).toBe(45);
});

test("Studio Physics Lab loads Rapier only on continuous play", async ({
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
  const loads = [];
  page.on("request", (r) => {
    if (/rapier/i.test(r.url())) loads.push(r.url());
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/physics-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();

  await page.getByText("Jump", { exact: true }).first().click();
  await expect(page.getByLabel("Velocity Y (px/s)")).toHaveValue("-500");
  const canvas = page.locator(".stage canvas").first();
  const before = await canvas.screenshot();
  expect(loads).toHaveLength(0);
  await page.getByTitle("Play continuously / Pause").click();
  await expect.poll(() => loads.length).toBeGreaterThan(0);
  await expect
    .poll(async () => (await canvas.screenshot()).equals(before))
    .toBe(false);
  await page.getByTitle("Stop", { exact: true }).click();
  expect(errors).toEqual([]);
});

test("Gameplay SDK moves grounded bodies and rejects air jumps", async ({
  page,
}) => {
  const root = "example-projects/physics-lab/",
    name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const f of JSON.parse(data[name].toString()).files)
    data[f] = await readFile(root + f);
  const entry = await openRuntime(page, data);
  const result = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const v = await loadProjectScene("demo.project.orbit");

    v.seek(1.5);
    const floor = v.getBody("Ground").grounded,
      platform = v.getBody("Landing").grounded;
    const moved = v.moveX("Ground", 100),
      jump = v.jump("Ground", 350),
      double = v.jump("Ground", 350);
    v.seek(1.7);
    const air = v.getBody("Ground");
    v.seek(0.1);
    const reset = v.getBody("Ground");
    v.destroy();
    return { floor, platform, moved, jump, double, air, reset };
  }, entry.fileName);
  expect(result).toMatchObject({
    floor: true,
    platform: true,
    moved: true,
    jump: true,
    double: false,
    air: { grounded: false },
    reset: { grounded: false },
  });
  expect(result.air.x).toBeCloseTo(100, 0);
  expect(result.air.y).toBeLessThan(210);
  expect(result.reset.x).toBeCloseTo(80, 0);
});

test("Particle Lab reproduces motion trails and bursts on reverse seek", async ({
  page,
}) => {
  const root = "example-projects/particle-lab/",
    name = "demo.project.orbit";
  const data = { [name]: await readFile(root + name) };
  for (const f of JSON.parse(data[name].toString()).files)
    data[f] = await readFile(root + f);
  const entry = await openRuntime(page, data);
  const result = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const v = await loadProjectScene("demo.project.orbit");

    const layers = v.container.children.filter((n) => n.particleChildren);
    const trail = layers.find((n) => n.label === "Particles · Rocket");
    const burst = layers.find((n) => n !== trail);
    function sample(t) {
      v.seek(t);
      return trail.particleChildren.map((p) => [
        p.x,
        p.y,
        p.scaleX,
        p.alpha,
        p.tint,
      ]);
    }
    const start = sample(0),
      early = burst.particleChildren.length;
    const first = sample(1.4),
      count = burst.particleChildren.length;
    sample(4);
    const again = sample(1.4);
    v.destroy();
    return { start, early, first, count, again };
  }, entry.fileName);
  expect(result.start).toHaveLength(1);
  expect(result.early).toBe(0);
  expect(result.count).toBe(96);
  expect(result.first.length).toBeGreaterThan(20);
  expect(result.first).toEqual(result.again);
  expect(result.first[0][0]).toBeGreaterThan(result.first.at(-1)[0]);
});

test("Studio Particle Lab edits, saves and reloads presets", async ({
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
  const loads = [];
  page.on("request", (r) => {
    if (/rapier/i.test(r.url())) loads.push(r.url());
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/particle-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();

  await page.getByText("Rocket", { exact: true }).first().click();
  await page.getByRole("button", { name: "Particles", exact: true }).click();
  const panel = page.getByRole("region", { name: "Particle Editor" });
  await expect(
    panel.getByLabel("Particle texture").locator("option:checked"),
  ).toHaveText("star.png");
  await panel.getByLabel("Particle time").fill("1.4");
  await expect(panel.locator("code")).toContainText("1.40");
  await page.screenshot({ path: "logs/particle-lab.png" });
  const origin = page.getByTitle("Move emitter · Rocket");
  const at = await origin.boundingBox();
  await page.mouse.move(at.x + 12, at.y + 12);
  await page.mouse.down();
  await page.mouse.move(at.x - 35, at.y + 31, { steps: 4 });
  await page.mouse.up();
  const moved = await origin.boundingBox();
  expect(moved.x).toBeCloseTo(at.x - 47, 0);
  expect(moved.y).toBeCloseTo(at.y + 19, 0);
  await panel.getByText("Spawn origin & direction", { exact: true }).click();
  await expect(panel.getByLabel("Offset X", { exact: true })).not.toHaveValue(
    "-68",
  );
  await page.getByTitle("Undo", { exact: true }).click();
  await expect(panel.getByLabel("Offset X", { exact: true })).toHaveValue(
    "-68",
  );

  expect(loads).toHaveLength(0);
  await panel.getByLabel("Particle preset").selectOption("Fireworks");
  await expect(panel.getByLabel("Burst")).toHaveValue("96");
  const downloading = page.waitForEvent("download");
  await panel.getByText("Save preset").click();
  const path = await (await downloading).path();
  const preset = JSON.parse(await readFile(path, "utf8"));
  expect(preset.settings.texture).toBe("assets/star.png");
  await panel.getByLabel("Particle preset").selectOption("Snow");
  await expect(panel.getByLabel("Burst")).toHaveValue("0");
  await panel.locator("input[type=file]").setInputFiles(path);
  await expect(panel.getByLabel("Burst")).toHaveValue("96");
  await panel.getByTitle("Stop particle preview").click();
  await page.getByTitle("Undo", { exact: true }).click();
  await expect(panel.getByLabel("Burst")).toHaveValue("0");
  expect(errors).toEqual([]);
});

test("Particle Lab creates emitters and exports atlas frame bindings", async ({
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
  const button = page.getByRole("button", { name: "Particles", exact: true });
  await button.click();
  await page.getByText("New Particle Emitter", { exact: true }).click();
  const panel = page.getByRole("region", { name: "Particle Editor" });
  await expect(panel.getByLabel("Rate / s")).toHaveValue("38");
  await panel.getByTitle("Stop particle preview").click();
  await page.reload();
  await openExample(page);
  await page.getByText("Rocket", { exact: true }).first().click();
  await button.click();
  await panel.getByText("Add Particle Emitter to Rocket").click();
  await panel
    .getByLabel("Particle texture")
    .selectOption({ label: "Space Kit" });
  const frame = panel.getByLabel("Particle frame");
  await frame.selectOption({ index: 1 });
  const name = await frame.inputValue();
  await panel.getByTitle("Stop particle preview").click();
  const download = page.waitForEvent("download");
  await page.getByText("Export JSON").click();
  const scene = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  const effect = scene.items
    .find((i) => i.name === "Rocket")
    .nativeComponents.find((c) => c.type === "orbit.particles");
  expect(effect.properties.frame).toBe(name);
  expect(
    scene.assets.find((a) => a.id === effect.properties.texture).name,
  ).toBe("Space Kit");
  expect(errors).toEqual([]);
});

test("Floating emitter edits independent behaviors and origin with undo", async ({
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
  await page.getByRole("button", { name: "Particles", exact: true }).click();
  const panel = page.getByRole("region", { name: "Particle Editor" });
  const create = panel.getByRole("button", { name: "New Particle Emitter" });
  const header = await page.getByTitle("Move panel").boundingBox();
  const action = await create.boundingBox();
  expect(action.y).toBeGreaterThan(header.y + header.height);
  await create.click();
  const marker = page.getByTitle("Move emitter · Particle Emitter");
  await expect(marker).toBeVisible();
  await expect(page.locator(".bounds")).toHaveCount(0);
  async function drag(el, x, y) {
    const box = await el.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      box.x + box.width / 2 + x,
      box.y + box.height / 2 + y,
      { steps: 5 },
    );
    await page.mouse.up();
  }
  const before = await marker.boundingBox();
  await drag(marker, -90, -35);
  expect((await marker.boundingBox()).x).toBeCloseTo(before.x - 90, 0);
  await page.getByTitle("Undo", { exact: true }).click();
  expect((await marker.boundingBox()).x).toBeCloseTo(before.x, 0);
  const shape = panel.getByLabel("Spawn shape", { exact: true });
  await expect(shape).toHaveValue("Point");
  await shape.selectOption("Rectangle");
  await expect(page.locator(".spawn-guide rect")).toHaveAttribute(
    "width",
    "100",
  );
  await shape.selectOption("Torus");
  await panel.getByLabel("Inner radius").fill("25");
  await panel.getByLabel("Inner radius").press("Tab");
  await expect(page.locator(".spawn-guide circle")).toHaveAttribute("r", "25");
  await expect(page.locator(".spawn-guide ellipse")).toHaveAttribute(
    "rx",
    "80",
  );
  await shape.selectOption("Point");
  await expect(page.locator(".spawn-guide")).toHaveCount(0);
  const picker = panel.getByLabel("Add behavior");
  for (const kind of ["color", "alphaStatic", "moveAcceleration", "rotation"])
    await picker.selectOption(kind);
  await panel.getByRole("button", { name: "Add point" }).click();
  await expect(panel.getByLabel("Color time 2")).toHaveValue("0.5");
  await panel.getByLabel("Color time 2").fill("0.3");
  await panel.getByLabel("Color time 2").press("Tab");
  await expect(panel.getByLabel("Color time 2")).toHaveValue("0.3");
  await panel.getByLabel("Enable Rotation", { exact: true }).uncheck();
  await panel.getByTitle("Remove Static alpha").click();
  await expect(panel.getByLabel("Enable Static alpha")).toHaveCount(0);
  await expect(panel.getByLabel("Color time 2")).toHaveValue("0.3");
  const grip = page.getByTitle("Move panel");
  const pos = await grip.boundingBox();
  await drag(grip, -120, 0);
  expect((await grip.boundingBox()).x).toBeCloseTo(pos.x - 120, 0);
  await page.getByTitle("Close panel").click();
  await expect(panel).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Creek camera follows the playable route and clamps at both ends", async ({
  page,
}) => {
  const root = "example-projects/platform-game/";
  const manifest = "demo.project.orbit";
  const data = { [manifest]: await readFile(root + manifest) };
  for (const f of JSON.parse(data[manifest].toString()).files)
    data[f] = await readFile(root + f);
  const entry = await openRuntime(page, data);
  const result = await page.evaluate(async (file) => {
    const { loadProjectScene } = await import("./" + file);
    const v = await loadProjectScene("demo.project.orbit");
    const jumps = [305, 1050, 1540, 1760, 1970];
    let error = 0;
    try {
      for (let frame = 1; frame <= 780; frame++) {
        v.seek(frame / 60);
        const body = v.getBody("Hero");
        if (body.y > 260) throw Error("Fell into water at " + body.x);
        const scroll = Math.min(1920, Math.max(0, body.x - 248));
        error = Math.max(
          error,
          Math.abs(v.container.x + scroll),
          Math.abs(v.container.y),
        );
        if (body.x >= 2400) return { error, jumps, end: v.container.x };
        v.moveX("Hero", 220);
        if (body.x >= jumps[0] && body.grounded && v.jump("Hero", 510))
          jumps.shift();
      }
      throw Error("Finish unreachable");
    } finally {
      v.destroy();
    }
  }, entry.fileName);
  expect(result.jumps).toEqual([]);
  expect(result.error).toBeLessThan(0.1);
  expect(result.end).toBe(-1920);
});
