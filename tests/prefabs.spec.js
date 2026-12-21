import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import {
  blank,
  sprite,
  createPrefab,
  placePrefab,
  editPrefab,
  check,
  serializeScene,
} from "@orbit/core";

test("prefabs remap subtrees, isolate nested overrides and survive serialization", () => {
  const s = blank();
  const root = { ...sprite("", "Root", 10, 20), group: true };
  const child = { ...sprite("", "Child", 1, 2), group: true, parent: root.id };
  root.components = [
    {
      component: "Example",
      script: "Test.ts",
      enabled: true,
      values: {
        target: { $ref: "SceneObject", id: child.id },
        other: { $ref: "SceneObject", id: "outside" },
        settings: { speed: 1, size: 1 },
      },
    },
  ];
  s.items.push(root, child);
  s.clips.push({
    id: "move",
    target: root.id,
    field: "x",
    start: 0,
    duration: 1,
    to: 100,
    ease: "none",
  });
  const p = createPrefab(s, root.id);
  const id = placePrefab(s, p.id, 110, 120);
  const get = () => s.items.find((n) => n.id === id);
  const values = () => get().components[0].values;
  expect(values().target.id).toBe(s.items.find((n) => n.parent === id).id);
  expect(values().other.id).toBe("");
  expect(s.clips.at(-1).to).toBe(200);
  values().settings.size = 5;
  root.components[0].values.settings = { speed: 2, size: 2 };
  editPrefab(s, root.id, "apply");
  expect(values().settings).toEqual({ speed: 2, size: 5 });
  editPrefab(s, id, "revert");
  expect(values().settings.size).toBe(2);
  expect(get().x).toBe(110);
  const saved = JSON.parse(serializeScene(s).json);
  check(saved);
  editPrefab(saved, id, "unpack");
  expect(saved.items.filter((n) => n.prefab)).toHaveLength(2);
});

test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});
test("create a prefab in Assets and drop a new instance", async ({ page }) => {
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

  await page
    .locator(".name")
    .filter({ hasText: "Launch" })
    .first()
    .dragTo(page.locator(".assets"));
  const card = page.getByTitle("Drag prefab onto scene · Launch");
  await expect(card).toBeVisible();
  await card.dragTo(page.locator(".viewport"));
  await expect(page.locator(".name").filter({ hasText: "Launch" })).toHaveCount(
    2,
  );
  await expect(panel.getByLabel("target")).toHaveValue("");
  await expect(
    panel.getByLabel("sound").locator("option:checked"),
  ).toContainText("Launch");
  const input = page.getByLabel("Object name");
  await input.fill("Duplicate");
  await input.press("Tab");
  await page.getByRole("button", { name: "Revert", exact: true }).click();
  await expect(input).toHaveValue("Launch");
  const download = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const buffer = await readFile(await (await download).path());
  await page.locator("input[type=file]").first().setInputFiles({
    name: "prefabs.zip",
    mimeType: "application/zip",
    buffer,
  });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  await expect(card).toBeVisible();
  await card.dragTo(page.locator(".viewport"));
  await expect(page.locator(".name").filter({ hasText: "Launch" })).toHaveCount(
    3,
  );
  await expect(
    panel.getByLabel("sound").locator("option:checked"),
  ).toContainText("Launch");
  await expect(
    panel.getByLabel("icon").locator("option:checked"),
  ).toContainText("rocket");
  const dialog = page.getByRole("dialog");
  await card.click();
  await page.getByTitle("Remove Launch from Assets").click();
  await dialog.getByText("Cancel").click();
  await expect(card).toBeVisible();
  await card.press("Delete");
  await dialog.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(card).toHaveCount(0);
  await expect(page.locator(".name").filter({ hasText: "Launch" })).toHaveCount(
    3,
  );
  await expect(page.locator(".prefabActions")).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await expect(card).toBeVisible();
  await expect(page.locator(".prefabActions")).toBeVisible();
  await page.locator(".assets .soundTile").click();
  await page.locator(".removeAsset").click();
  await expect(dialog).toContainText("Asset in use");
  await expect(dialog).toContainText("Prefab · Launch");
  await dialog.getByText("OK", { exact: true }).click();
  expect(errors).toEqual([]);
});
