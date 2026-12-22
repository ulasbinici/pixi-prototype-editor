import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { newMotion, pathData, validateMotion } from "@orbit/core";
test("motion export preserves handles and rejects invalid timing", () => {
  const m = newMotion();
  validateMotion({ ...m, repeat: -1 });
  for (const repeat of [-2, -0.5])
    expect(() => validateMotion({ ...m, repeat })).toThrow();
  m.points.push({ x: 100, y: 50, incoming: { x: 80, y: 0 } });
  expect(pathData(m)).toBe("M0,0 C0,0 80,0 100,50");
  expect(() => validateMotion({ ...m, duration: 0 })).toThrow();
});

test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});
test("draw and export motion paths", async ({ page }) => {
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
    .setInputFiles("example-projects/motion-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();

  await expect(page.getByTitle("-1 = infinite")).toBeVisible();
  const starts = await page
    .locator(
      ".pathPanel .propertyRows :is(input, select), .extraTransform input, .propfield input, .appearance :is(input, select)",
    )
    .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().left));
  expect(starts.length).toBeGreaterThan(9);
  expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(1);
  const alpha = await page
    .getByTitle("Keyframe Alpha", { exact: true })
    .boundingBox();
  const rotation = await page
    .getByTitle("Keyframe Rotation", { exact: true })
    .boundingBox();
  expect(alpha.x).toBeCloseTo(rotation.x, 0);
  expect(alpha.x + alpha.width).toBeLessThan(starts[0]);
  await page.getByTitle("-1 = infinite").fill("-1");
  await page.getByTitle("-1 = infinite").press("Tab");
  await expect(page.getByLabel("Infinite")).toBeChecked();
  await page.getByTitle("Draw motion path").click();
  const overlay = page.locator('svg[aria-label="Motion path"]');
  await expect(
    overlay.locator("circle[data-index]:not([data-handle])"),
  ).toHaveCount(2);
  await overlay.click({ position: { x: 90, y: 80 } });
  await expect(
    overlay.locator("circle[data-index]:not([data-handle])"),
  ).toHaveCount(3);
  const knot = overlay.locator('circle[data-index="2"]:not([data-handle])');
  const box = await knot.boundingBox();
  await page.keyboard.down("Shift");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 20, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await expect(
    overlay.locator('circle[data-index="2"][data-handle]'),
  ).toHaveCount(2);
  await page.keyboard.press("Escape");
  for (const kind of ["path", "animation"]) {
    const download = page.waitForEvent("download");
    await page.getByText("Export " + kind, { exact: true }).click();
    const data = JSON.parse(
      await readFile(await (await download).path(), "utf8"),
    );
    expect(data.path).toContain(" C");
    if (kind === "animation") {
      expect(data.duration).toBe(4);
      expect(data.repeat).toBe(-1);
    }
  }
  await page.getByTitle("Draw motion path").click();
  const tools = page.getByRole("toolbar", { name: "Path tools" });
  const selectShape = (name) =>
    tools.getByRole("button", { name, exact: true }).click();
  for (const name of ["Arc", "Swirl", "Wave", "Spiral", "Sweep", "Zigzag"]) {
    await selectShape(name);
    await expect(page.locator(".shape .heading")).toContainText(name);
  }
  const peaks = page.getByLabel("Peaks", { exact: true });
  await peaks.fill("5");
  await peaks.press("Tab");
  const knots = overlay.locator("circle[data-index]:not([data-handle])");
  await expect(knots).toHaveCount(11);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(knots).toHaveCount(7);
  await selectShape("Pen");
  await expect(knots).toHaveCount(7);
  await expect(peaks).toHaveCount(0);
  await selectShape("Done");
  await page.getByRole("button", { name: "Timeline", exact: true }).click();
  await expect(page.locator(".lane .fxBlock").first()).toContainText(
    "sine.inOut",
  );
  expect(errors).toEqual([]);
});
