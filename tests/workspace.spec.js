import { test, expect } from "@playwright/test";
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
  viewport: { width: 1440, height: 900 },
});
test("workspace resizes, wraps assets and switches between code and scene", async ({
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
    .setInputFiles("example-projects/space-example");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project" })
    .click();
  await expect(page.getByLabel("Active scene")).toContainText("Lunar Drift");
  const divider = (label) =>
    page.getByRole("button", { name: "Resize " + label });
  async function resize(label, dx, dy) {
    const box = await divider(label).boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 6 });
    await page.mouse.up();
  }
  const left = page.locator("main > aside:not(.right)"),
    right = page.locator(".right"),
    bottom = page.locator(".bottom");
  const initial = await left.boundingBox(),
    before = await right.boundingBox(),
    base = await bottom.boundingBox();
  await resize("Hierarchy", 65, 0);
  await resize("Inspector", -54, 0);
  await resize("bottom panel", 0, -240);
  await expect(left).toHaveCSS("width", initial.width + 65 + "px");
  await expect(right).toHaveCSS("width", before.width + 54 + "px");
  await expect(bottom).toHaveCSS("height", base.height + 240 + "px");
  const transform = right.locator("summary").filter({ hasText: "Transform" });
  await transform.click();
  await expect(right.getByLabel("Parent", { exact: true })).toBeHidden();
  await expect(right.getByLabel("Add Component")).toBeVisible();
  await transform.click();
  await expect(right.getByLabel("Parent", { exact: true })).toBeVisible();
  const camera = right.locator("summary").filter({ hasText: "Camera 2D" });
  await expect(camera).toHaveCount(0);
  await right.getByLabel("Add Component").selectOption("orbit.camera");
  await expect(camera).toBeVisible();
  await right
    .getByRole("button", { name: "Remove camera", exact: true })
    .click();
  await expect(camera).toHaveCount(0);
  await page.locator(".atlasTile").filter({ hasText: "Orbit FX" }).dblclick();
  await expect(page.locator(".frameTile")).toHaveCount(60);
  const visibleRows = await page.locator(".assets").evaluate((el) => {
    const bounds = el.getBoundingClientRect();
    return new Set(
      Array.from(el.querySelectorAll(".frameTile"), (tile) =>
        tile.getBoundingClientRect(),
      )
        .filter((r) => r.top >= bounds.top && r.bottom <= bounds.bottom)
        .map((r) => r.top),
    ).size;
  });
  expect(visibleRows).toBeGreaterThanOrEqual(3);
  await page.screenshot({ path: "test-results/layout-assets.png" });
  await page.getByRole("button", { name: "Project", exact: true }).click();
  await page.getByRole("button", { name: "Filter project files" }).click();
  await page.getByRole("checkbox", { name: "Scripts", exact: true }).check();
  await page.keyboard.press("Escape");
  await page.locator(".assets button[title^='Open ']").first().click();
  const code = page.locator("section .monaco-editor").first();
  await expect(code).toBeVisible({ timeout: 10000 });
  expect((await code.boundingBox()).height).toBeGreaterThan(450);
  await expect(page.locator(".viewport")).toBeHidden();
  await expect(page.locator(".diagnostic")).toContainText("No errors");
  await page.screenshot({ path: "test-results/layout-code.png" });
  const other = page.locator(".assets button").filter({ hasText: "Hover.ts" });
  await other.click();
  await expect(page.locator(".codeTab")).toHaveCount(2);
  await page.getByTitle("Close tab · Hover.ts").click();
  await expect(page.locator(".codeTab")).toHaveCount(1);
  await page.getByTitle("Show scene").click();
  await expect(page.locator(".viewport")).toBeVisible();
  await expect(bottom).toHaveCSS("height", base.height + 240 + "px");
  await page.locator(".codeTab").click();
  await expect(code).toBeVisible();
  await page.reload();
  await expect(left).toHaveCSS("width", initial.width + 65 + "px");
  await expect(bottom).toHaveCSS("height", base.height + 240 + "px");
  await divider("Hierarchy").dblclick();
  await expect(left).toHaveCSS("width", initial.width + "px");
  expect(errors).toEqual([]);
});

test("Project browser and new tab play a trusted in-memory scene", async ({
  page,
  context,
}) => {
  await context.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/browser-lab");
  await page
    .getByRole("dialog")
    .getByText("Open project", { exact: true })
    .last()
    .click();
  await page.getByTitle("List view").click();
  await page.getByLabel("Search project").fill("Spin");
  await expect(page.getByTitle("Open Effects/Spin.ts")).toBeVisible();
  const file = page.getByTitle("Open Effects/Spin.ts");
  await page.locator('[data-object="Hero"]').click();
  await expect(
    page.locator("option:has-text('Effects/Spin.ts / Spin')"),
  ).toHaveCount(1);
  await file.dragTo(page.locator('[data-object="Hero"]'));
  await expect(page.getByLabel("Enable Effects/Spin.ts")).toBeChecked();
  const popup = page.waitForEvent("popup");
  await page.getByTitle("Play in new tab").click();
  const preview = await popup;
  const errors = [];
  preview.on("pageerror", (e) => errors.push(e.message));
  await preview
    .getByText("Trust and run", { exact: true })
    .click({ timeout: 12000 });
  await expect(preview.locator(".player canvas")).toBeVisible();
  await expect(preview.locator(".bottom")).toHaveCount(0);
  await expect(preview.locator("iframe")).toHaveCount(1, { timeout: 12000 });
  await preview.keyboard.press("Space");
  await preview.mouse.click(400, 400);
  await preview.close();
  expect(errors).toEqual([]);
  await expect(page.getByTitle("Open Effects/Spin.ts")).toBeVisible();
  await file.click({ button: "right" });
  await page.getByLabel("Script name").fill("Motion/Spin");
  await page.getByRole("button", { name: "Rename / move" }).click();
  await expect(page.getByTitle("Open Motion/Spin.ts")).toBeVisible();
  await page.getByTitle("Show scene").click();
  await expect(page.getByLabel("Enable Motion/Spin.ts")).toBeChecked();
});

test("Project combines filters and aligns Runner thumbnails", async ({
  page,
}) => {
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
    .getByText("Open project", { exact: true })
    .last()
    .click();
  const script = page.getByTitle("Open Runner.ts");
  await expect(script).toBeVisible();
  for (const size of ["64", "92", "144"]) {
    await page.getByLabel("Thumbnail size").fill(size);
    const boxes = await page
      .locator(".assets > button > :is(img,.waveBox,.frameBox)")
      .evaluateAll((nodes) =>
        nodes.map((n) => [n.offsetWidth, n.offsetHeight]),
      );
    expect(boxes.length).toBeGreaterThan(5);
    for (const box of boxes)
      expect(box).toEqual([+size, Math.round(+size * 0.76)]);
  }
  await page.getByLabel("Thumbnail size").fill("92");
  await page.getByLabel("Filter project files").click();
  const menu = page.locator("#project-types");
  await menu.getByLabel("Images").check();
  await expect(script).toHaveCount(0);
  await menu.getByLabel("Scripts").check();
  await expect(script).toBeVisible();
  await expect(page.locator(".assets img")).toHaveCount(2);
  await expect(page.locator(".assets .waveBox")).toHaveCount(0);
  await page.screenshot({ path: "logs/filter.png" });
  await menu.getByRole("button").click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(page.locator(".assets .waveBox")).toBeVisible();
  await page.locator(".bottom").screenshot({ path: "logs/cards.png" });
});
