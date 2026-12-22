import { unzipSync, strFromU8 } from "fflate";
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
  viewport: { width: 1440, height: 900 },
});
test.beforeEach(async ({ page }) => {
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await expect(page.getByTitle("New scene")).toBeEnabled();
});
async function open(page, name) {
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/" + name);
  await page
    .getByRole("dialog")
    .getByText("Open project", { exact: true })
    .last()
    .click();
  await expect(page.getByLabel("Active scene")).not.toContainText("Untitled");
}
async function menu(page, title, action) {
  await page
    .locator(".menus summary")
    .filter({ hasText: title })
    .click({ timeout: 2500 });
  await page
    .locator(".menus details[open]")
    .getByText(action, { exact: true })
    .click({ timeout: 2500 });
}
test("Frame All shows and selects the off-camera finish label", async ({
  page,
}) => {
  await open(page, "platform-game");
  await page.getByTitle("Frame all objects").click();
  const b = await page.locator(".stage").boundingBox();
  const x = b.x + (2497 * b.width) / 640,
    y = b.y + (163 * b.height) / 352;
  expect(x).toBeGreaterThan(b.x + b.width);
  await page.mouse.click(x, y);
  await page.screenshot({ path: "logs/level.png" });
  await expect(page.getByLabel("Object name")).toHaveValue("Finish");
  await page.keyboard.press("f");
  await page.getByTitle("Play / Pause timeline").click();
  await expect(page.locator(".stage canvas").first()).toHaveAttribute(
    "width",
    "640",
  );
});
test("Workspace settings, marquee and unsaved project guard", async ({
  page,
}) => {
  await open(page, "browser-lab");
  await menu(page, "Settings", "Grid & Snapping…");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "32", exact: true }).click();
  await dialog.getByLabel("Show grid").check();
  await dialog.getByLabel("Snap to grid").check();
  await dialog.getByText("Done", { exact: true }).click();
  await menu(page, "View", "Show Rulers");
  await expect(page.locator(".ruler")).toHaveCount(2);
  for (const axis of ["vertical", "horizontal"]) {
    const fits = await page.locator(".ruler." + axis).evaluate((ruler) => {
      const box = ruler.getBoundingClientRect();
      const labels = Array.from(ruler.querySelectorAll("span"));
      return (
        labels.length > 0 &&
        labels.every((label) => {
          const range = document.createRange();
          range.selectNodeContents(label);
          const text = range.getBoundingClientRect();
          return ruler.classList.contains("vertical")
            ? text.left >= box.left && text.right <= box.right
            : text.top >= box.top && text.bottom <= box.bottom;
        })
      );
    });
    expect(fits, axis + " ruler labels").toBe(true);
  }
  const b = await page.locator(".stage").boundingBox();
  await page.mouse.click(b.x + 5, b.y + 5);
  await page.mouse.move(b.x + 10, b.y + 10);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.8);
  await expect(page.locator(".marquee")).toBeVisible();
  await page.mouse.up();
  await expect(page.getByLabel("Object name")).toHaveValue("Hero");
  await menu(page, "File", "Close Project");
  await dialog.getByText("Cancel").click();
  await expect(page.getByLabel("Object name")).toHaveValue("Hero");
  await menu(page, "File", "New Project");
  await dialog.getByText("Discard changes", { exact: true }).click();
  await expect(page.locator("[data-object]")).toHaveCount(0);
});

test("Runner viewport pans beyond the right edge and returns after playback", async ({
  page,
}) => {
  await open(page, "infinite-runner");
  const stage = page.locator(".stage");
  const b = await stage.boundingBox();
  await page.keyboard.down("Space");
  await expect(page.locator(".viewport")).toHaveClass(/hand/);
  await page.mouse.move(b.x + b.width * 0.8, b.y + 50);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.25, b.y + 50, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up("Space");
  const p = await stage.boundingBox();
  expect(p.x).toBeLessThan(b.x - b.width * 0.5);
  await page.mouse.click(
    p.x + (p.width * 2160) / 1920,
    p.y + (p.height * 785) / 1080,
  );
  await page.screenshot({ path: "logs/runner-viewport.png" });
  await expect(page.getByLabel("Object name")).toHaveValue("Tower2x2");
  await page.getByTitle("Play / Pause timeline").click();
  await expect
    .poll(async () => (await stage.boundingBox()).x)
    .toBeCloseTo(b.x, 0);
  await page.getByTitle("Stop", { exact: true }).click();
  await expect
    .poll(async () => (await stage.boundingBox()).x)
    .toBeCloseTo(p.x, 0);
});

test("Tile grid aligns movement and survives a project ZIP", async ({
  page,
}) => {
  await open(page, "browser-lab");
  await menu(page, "Settings", "Grid & Snapping…");
  const d = page.getByRole("dialog");
  await d.getByLabel("Cell width").fill("32");
  await d.getByLabel("Cell height").fill("16");
  await d.getByLabel("Offset X").fill("5");
  await d.getByLabel("Snap to grid").check();
  await d.getByText("Done", { exact: true }).click();
  const b = await page.locator(".stage").boundingBox();
  const x = b.x + b.width / 2 - 30,
    y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 45, y + 23, { steps: 4 });
  await page.mouse.up();
  const wait = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const zip = unzipSync(await readFile(await (await wait).path()));
  const scene = JSON.parse(strFromU8(zip["scene.json"]));
  expect(scene.editor).toBeUndefined();
  expect((scene.items[0].x - 5) % 32).toBe(0);
  expect(scene.items[0].y % 16).toBe(0);
  expect(JSON.parse(strFromU8(zip["project.json"])).editor.grid).toMatchObject({
    width: 32,
    height: 16,
    x: 5,
  });
  await menu(page, "File", "New Project");
  await expect(page.getByTitle("Snap to grid · 64 × 64")).toBeVisible();
  await page
    .locator('input[accept*=".zip"]')
    .first()
    .setInputFiles(await (await wait).path());
  await page
    .getByRole("dialog")
    .getByText("Open project", { exact: true })
    .last()
    .click();
  await expect(page.getByTitle("Snap to grid · 32 × 16")).toBeVisible();
});

test("Runner reveals nested selections and re-scrolls without moving the viewport", async ({
  page,
}) => {
  await open(page, "infinite-runner");
  const list = page.locator(".hierarchyRows");
  await expect(list.locator(".row")).toHaveCount(6);
  const b = await page.locator(".stage").boundingBox();
  const click = () =>
    page.mouse.click(
      b.x + (216 * b.width) / 1920,
      b.y + (801 * b.height) / 1080,
    );
  await click();
  const selected = list.locator(".row.active");
  await expect(selected).toHaveCount(1);
  await expect(selected).toBeInViewport({ ratio: 0.95 });
  await page.getByTitle("Expand all groups").click();
  await expect(list.locator(".row")).toHaveCount(172);
  await list.evaluate((el) => (el.scrollTop = 0));
  await expect(selected).not.toBeInViewport();
  await click();
  await expect(selected).toBeInViewport({ ratio: 0.95 });
  await expect(page.locator(".stage")).toBeVisible();
  expect(await page.locator(".stage").boundingBox()).toEqual(b);
  await page.getByTitle("Collapse all groups").click();
  await expect(list.locator(".row")).toHaveCount(6);
  await page.mouse.click(
    b.x + (1400 * b.width) / 1920,
    b.y + (787 * b.height) / 1080,
  );
  await expect(list.locator("[data-object=Gate0Block]")).toBeVisible();
  await expect(selected).toBeInViewport({ ratio: 0.95 });
  await expect(page.getByText("Prefab · Block", { exact: true })).toBeVisible();
});

test("ruler guides support precise editing and clearing", async ({ page }) => {
  await menu(page, "View", "Show Rulers");
  const ruler = await page.locator(".ruler.horizontal").boundingBox();
  const x = ruler.x + 220;
  await page.mouse.move(x, ruler.y + 8);
  await page.mouse.down();
  await page.mouse.move(x, ruler.y + 120, { steps: 4 });
  await page.mouse.up();
  const guide = page.locator(".guide");
  await expect(guide).toHaveCount(1);
  await guide.dblclick();
  await page.getByLabel("Guide coordinate").fill("100");
  await page.getByTitle("Apply coordinate").click();
  await expect(guide).toHaveAttribute("aria-label", "y guide 100");
  await menu(page, "View", "Clear Guides");
  await expect(guide).toHaveCount(0);
});

test("parent selection can drill through to a nested object with Alt", async ({
  page,
}) => {
  await open(page, "infinite-runner");
  await menu(page, "Settings", "Select Parent Groups");
  const b = await page.locator(".stage").boundingBox();
  const click = () =>
    page.mouse.click(
      b.x + (216 * b.width) / 1920,
      b.y + (801 * b.height) / 1080,
    );
  await click();
  const field = page.getByLabel("Object name");
  const group = await field.inputValue();
  await page.keyboard.down("Alt");
  await click();
  await page.keyboard.up("Alt");
  await expect(field).not.toHaveValue(group);
});

test("shared inspector applies alpha as one undoable change", async ({
  page,
}) => {
  await open(page, "browser-lab");
  await menu(page, "Edit", "Duplicate");
  await menu(page, "Edit", "Duplicate");
  await menu(page, "Edit", "Select All");
  await page.getByTitle("Distribute centers on X").click();
  const field = page.getByLabel("Selection alpha");
  await field.fill("0.42");
  await field.press("Enter");
  await field.blur();
  await expect(field).toHaveValue("0.42");
  await menu(page, "Edit", "Undo");
  await expect(field).not.toHaveValue("0.42");
});

test("scene context menu targets the object under the pointer", async ({
  page,
}) => {
  await open(page, "browser-lab");
  await menu(page, "View", "Smart Guides");
  const b = await page.locator(".stage").boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, {
    button: "right",
  });
  const actions = page.getByRole("group", { name: "Scene actions" });
  await expect(actions).toBeVisible();
  await actions.getByText("Frame All").click();
  await expect(actions).toHaveCount(0);
});

test("palette, shortcut and named panel layout survive a reload", async ({
  page,
}) => {
  await page.keyboard.press("Control+k");
  const query = page.getByLabel("Search commands");
  await query.fill("Show Rulers");
  await query.press("Enter");
  await expect(page.locator(".ruler")).toHaveCount(2);
  await menu(page, "Settings", "Keyboard Shortcuts…");
  await page.getByLabel("Shortcut for Show Rulers").press("Alt+Shift+H");
  await page.getByRole("dialog").getByText("Done", { exact: true }).click();
  const divider = await page
    .getByRole("button", { name: "Resize Inspector" })
    .boundingBox();
  await page.mouse.move(divider.x + 2, divider.y + 80);
  await page.mouse.down();
  await page.mouse.move(divider.x - 48, divider.y + 80, { steps: 5 });
  await page.mouse.up();
  const savedWidth = (await page.locator(".right").boundingBox()).width;
  await menu(page, "Window", "Timeline");
  await menu(page, "Window", "Saved Layouts…");
  await page.getByLabel("Layout name").fill("Animation");
  await page.getByText("Save layout", { exact: true }).click();
  await page.reload();
  await expect(page.getByTitle("New scene")).toBeEnabled();
  await page.keyboard.press("Alt+Shift+H");
  await expect(page.locator(".ruler")).toHaveCount(0);
  await menu(page, "Window", "Reset Layout");
  await expect(page.locator(".right")).not.toHaveCSS(
    "width",
    savedWidth + "px",
  );
  await menu(page, "Window", "Saved Layouts…");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Animation/ })
    .click();
  await expect(page.locator(".right")).toHaveCSS("width", savedWidth + "px");
  await expect(page.locator(".bottom .tabs .chosen")).toHaveText("Timeline");
});

test("drag snaps the object pivot to a ruler and Alt bypasses alignment", async ({
  page,
}) => {
  await open(page, "browser-lab");
  await menu(page, "View", "Show Rulers");
  const ruler = await page.locator(".ruler.horizontal").boundingBox();
  const stage = await page.locator(".stage").boundingBox();
  const x = stage.x + stage.width / 2;
  const y = stage.y + stage.height / 2;
  await page.mouse.move(x, ruler.y + 6);
  await page.mouse.down();
  await page.mouse.move(x, y + 80, { steps: 4 });
  await page.mouse.up();
  const guide = await page.locator(".guide").boundingBox();
  const target = guide.y + guide.height / 2;
  await page.mouse.move(x + 12, y);
  await page.mouse.down();
  await page.mouse.move(x + 12, target - 4, { steps: 4 });
  const bounds = page.locator(".stage .bounds").first();
  const center = async () => {
    const b = await bounds.boundingBox();
    return b.y + b.height / 2;
  };
  await expect
    .poll(async () => Math.abs((await center()) - target))
    .toBeLessThan(1);
  await page.keyboard.down("Alt");
  await page.mouse.move(x + 12, target - 5);
  await expect
    .poll(async () => Math.abs((await center()) - target))
    .toBeGreaterThan(3);
  await page.mouse.up();
  await page.keyboard.up("Alt");
});

test("smart alignment follows another object and clears on release", async ({
  page,
}) => {
  await open(page, "browser-lab");
  await menu(page, "Edit", "Duplicate");
  await menu(page, "View", "Smart Guides");
  const b = await page.locator(".stage .bounds").first().boundingBox();
  const stage = await page.locator(".stage").boundingBox();
  await page.mouse.move(b.x + b.width / 2 + 10, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width + 100, stage.y + stage.height / 2 + 2, {
    steps: 5,
  });
  await expect(page.locator(".smart").first()).toBeVisible();
  await page.mouse.up();
  await expect(page.locator(".smart")).toHaveCount(0);
});
