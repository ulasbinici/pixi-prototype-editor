import { readFile } from "node:fs/promises";
import { stroke, cellAt } from "../apps/studio/src/tools/tileStroke";
import { test, expect } from "@playwright/test";
import { blank, createTilemap, check, serializeScene } from "@orbit/core";
test("tilemaps round trip and reject missing cells or unknown frames", () => {
  const scene = blank(),
    a = { id: "a", name: "Tiles", path: "assets/tiles.png" };
  scene.assets.push(a);
  const item = createTilemap(scene, a);
  scene.items.push(item);
  item.tilemap.cells[1] = "0";
  expect(JSON.parse(serializeScene(scene).json)).toEqual(scene);
  item.tilemap.cells[1] = "1";
  expect(() => check(scene)).toThrow(/frame/);
  item.tilemap.cells.pop();
  expect(() => check(scene)).toThrow(/tilemap/);
});

test("tile strokes interpolate, bound rectangles and respect fill barriers", () => {
  const m = {
    size: 32,
    columns: 4,
    rows: 2,
    cells: [null, null, "x", null, null, null, "x", null],
  };
  expect(cellAt(m, -1, 0)).toBe(-1);
  expect([...stroke(m, "Fill", 0).cells].sort()).toEqual([0, 1, 4, 5]);
  const line = stroke(m, "Brush", 0);
  line.visit(3);
  expect([...line.cells]).toEqual([0, 1, 2, 3]);
  const rect = stroke(m, "Rectangle", 7);
  rect.visit(2);
  expect([...rect.cells]).toEqual([2, 3, 6, 7]);
});

test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});
test("slice an image, fill the map and undo the entire fill", async ({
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
  await page.getByTitle("Add Tilemap", { exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Import a PNG");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.locator(".row")).toHaveCount(0);
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/motion-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  await page.getByTitle("Add Tilemap", { exact: true }).click();
  const modal = page.getByRole("dialog");
  const create = modal.getByRole("button", { name: "Create", exact: true });
  await expect(create).toBeDisabled();
  await modal
    .getByRole("combobox", { name: "Tileset", exact: true })
    .selectOption({ label: "nebula.png" });
  await expect(modal.locator("img")).toBeVisible();
  await modal.getByLabel("Tile height (px)").fill("");
  await expect(create).toBeDisabled();
  await modal.getByLabel("Tile height (px)").fill("32");
  await modal.getByLabel("Map columns").fill("0");
  await expect(create).toBeDisabled();
  await modal.getByLabel("Map columns").fill("20");
  await create.click();
  const field = page.getByLabel("Sheet columns");
  await field.fill("2");
  await field.press("Tab");
  await expect(page.locator(".palette canvas")).toHaveCount(2);
  await page.getByRole("button", { name: "Tile 1", exact: true }).click();
  await page.locator(".tools").getByText("Fill", { exact: true }).click();
  const surface = page.getByLabel("Tile painting surface");
  await surface.hover();
  await expect(surface.locator("image")).toHaveCount(1);
  await surface.click();
  const cells = async () => {
    const pending = page.waitForEvent("download");
    await page.getByText("Export JSON").click();
    return JSON.parse(
      await readFile(await (await pending).path(), "utf8"),
    ).items.at(-1).tilemap.cells;
  };
  expect(new Set(await cells())).toEqual(new Set(["1"]));
  await page.getByTitle("Undo", { exact: true }).click();
  expect(new Set(await cells())).toEqual(new Set([null]));
  expect(errors).toEqual([]);
});

test("switch valley layers and add an empty sibling", async ({ page }) => {
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  await page
    .locator("input[webkitdirectory]")
    .setInputFiles("example-projects/tilemap-lab");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  await page.getByText("Terrain", { exact: true }).first().click();
  await page.getByText("Open tile palette", { exact: true }).click();
  const picker = page.getByLabel("Paint layer");
  await expect(picker.locator("option")).toHaveCount(6);
  await picker.selectOption("Summits");
  await expect(page.getByLabel("Parallax X")).toHaveValue("0.25");
  await page
    .getByRole("button", { name: "Add tile layer", exact: true })
    .click();
  await expect(picker.locator("option")).toHaveCount(7);
  await page.getByTitle("Undo", { exact: true }).click();
  await page.getByText("Summits", { exact: true }).first().click();
  await expect(picker.locator("option")).toHaveCount(6);
});

test("collision painting changes only metadata and supports undo", async ({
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
    .setInputFiles("example-projects/tilemap-lab_collision");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  await page.getByText("Terrain", { exact: true }).first().click();
  await page.getByRole("button", { name: /Edit collisions/ }).click();
  await expect(page.locator("[data-collision]")).toHaveCount(4);
  const save = async () => {
    const file = page.waitForEvent("download");
    await page.getByText("Export JSON").click();
    return JSON.parse(
      await readFile(await (await file).path(), "utf8"),
    ).items.find((i) => i.id === "Terrain").tilemap;
  };
  const before = await save();
  expect(new Set(before.collisions)).toEqual(
    new Set([null, "Solid", "One-way", "Hazard", "Trigger"]),
  );
  await page.getByRole("button", { name: "Hazard", exact: true }).click();
  await page
    .getByLabel("Tile painting surface")
    .click({ position: { x: 5, y: 5 } });
  const after = await save();
  expect(after.cells).toEqual(before.cells);
  expect(after.collisions[0]).toBe("Hazard");
  await page.getByTitle("Undo", { exact: true }).click();
  expect(await save()).toEqual(before);
});

test("Skybridge Creek keeps the three crossings and a traversable upper route", async () => {
  const scene = JSON.parse(
    await readFile(
      "example-projects/platform-game/scenes/valley.scene.orbit",
      "utf8",
    ),
  );
  const terrain = scene.items.find((i) => i.id === "Terrain").tilemap;
  const row = terrain.collisions.slice(
    8 * terrain.columns,
    9 * terrain.columns,
  );
  expect(
    row.filter((cell, i) => cell === "Hazard" && row[i - 1] === "Solid"),
  ).toHaveLength(3);
  expect(terrain.collisions[4 * terrain.columns + 60]).toBe("One-way");
  expect(
    scene.items.filter(
      (i) =>
        i.tilemap &&
        i.nativeComponents?.some((c) => c.type === "orbit.parallax"),
    ),
  ).toHaveLength(5);
});
