import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";
import { build } from "vite";
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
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
  await expect(page.locator(".bounds")).toBeVisible();
  await page.screenshot({ path: "test-results/editor.png" });
  const box = await page.locator(".bounds").boundingBox();
  const x = page.locator(".props input").first();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 39, box.y + box.height / 2, {
    steps: 3,
  });
  await page.mouse.up();
  await expect(x).not.toHaveValue("477");
  await page.getByTitle("Undo").click();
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
  expect(JSON.parse(strFromU8(data["scene.json"]))).toEqual(doc);
  const inputs = page.locator("input[type=file]");
  await inputs.last().setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(data["assets/rocket.png"]),
  });
  await expect(page.locator(".row")).toHaveCount(6);
  page.on("dialog", (d) => d.accept());
  await inputs.first().setInputFiles({
    name: "scene.zip",
    mimeType: "application/zip",
    buffer: zip,
  });
  await expect(page.locator(".row")).toHaveCount(5);
  // Run the exported scene in an empty document with only the runtime bundle.
  const result = await build({
    configFile: false,
    logLevel: "error",
    build: { write: false, lib: { entry: "runtime.ts", formats: ["es"] } },
  });
  const chunks = (Array.isArray(result) ? result[0] : result).output;
  const entry = chunks.find((c) => c.isEntry);
  await page.route("http://localhost/player/**", (route) => {
    const key = new URL(route.request().url()).pathname.slice(
      "/player/".length,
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
  const positions = await page.evaluate(async (file) => {
    const { loadScene } = await import("./" + file);
    const view = await loadScene("scene.json");
    const rocket = view.sprites.get(view.scene.clips[0].target);
    if (view.container.children.at(-2) !== rocket)
      throw Error("Wrong Pixi child order");
    const xs = [rocket.x];
    view.seek(1);
    xs.push(rocket.x);
    view.seek(2);
    xs.push(rocket.x);
    view.destroy();
    return xs;
  }, entry.fileName);
  expect(positions[0]).toBe(477);
  expect(positions[1]).toBeGreaterThan(477);
  expect(positions[2]).toBe(830);
  expect(errors).toEqual([]);
});
