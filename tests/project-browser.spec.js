import { zipSync, unzipSync, strFromU8 } from "fflate";
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import {
  projectFolders,
  validateProjectPaths,
  validDirectory,
} from "@orbit/core";
test("nested project paths keep safe parents", () => {
  validateProjectPaths([
    "assets/world/land/grass.png",
    "scenes/game/intro.scene.orbit",
    "scripts/Game/Actor.ts",
  ]);
  expect(projectFolders([], ["assets/world/land"])).toContain("assets/world");
  for (const path of [
    "assets/../hidden",
    "scripts/2Bad",
    "fonts/CON",
    "assets//b",
  ])
    expect(validDirectory(path)).toBe(false);
  expect(() => validateProjectPaths(["assets/../../bad.png"])).toThrow();
});

test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
  viewport: { width: 1440, height: 900 },
});
async function openBrowser(page) {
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
  await expect(page.getByTitle("Open Runner.ts")).toBeVisible();
  await page.getByTitle("Project folders", { exact: true }).click();
}
async function folder(page, name) {
  await page.getByTitle("New folder", { exact: true }).click();
  await page.getByLabel("Project item name").fill(name);
  await page.getByLabel("Project item name").press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}
test("folder creation, rename and empty deletion", async ({ page }) => {
  await openBrowser(page);
  const tree = page.getByRole("navigation", { name: "Project folders" });
  await tree.getByTitle("assets", { exact: true }).click();
  await folder(page, "World");
  await tree.getByText("Rename folder").click();
  await page.getByLabel("Project item name").fill("Ground");
  await page.getByLabel("Project item name").press("Enter");
  await expect(tree.getByTitle("assets/Ground")).toHaveCount(1);
  await tree.getByText("Delete empty folder").click();
  await expect(tree.getByTitle("assets/Ground")).toHaveCount(0);
});

test("drag a spritesheet into a nested folder and rename its parent", async ({
  page,
}) => {
  await openBrowser(page);
  const tree = page.getByRole("navigation", { name: "Project folders" });
  await tree.getByTitle("assets", { exact: true }).click();
  await folder(page, "MeadowArt");
  await tree.getByTitle("assets", { exact: true }).click();
  const sheet = page.getByTitle("Double-click to open atlas Meadow");
  await sheet.dragTo(tree.getByTitle("assets/MeadowArt"));
  await expect(sheet).toBeVisible();
  await tree.getByText("Rename folder").click();
  await page.getByLabel("Project item name").fill("Ground");
  await page.getByLabel("Project item name").press("Enter");
  await expect(tree.getByTitle("assets/Ground")).toHaveCount(1);
  await expect(sheet).toBeVisible();
  await page.locator(".menus summary").filter({ hasText: "File" }).click();
  const download = page.waitForEvent("download");
  await page.getByText("Download ZIP", { exact: true }).click();
  const zip = unzipSync(await readFile(await (await download).path()));
  const scene = JSON.parse(strFromU8(zip["scene.json"]));
  expect(scene.assets[0]).toMatchObject({
    id: "meadow",
    path: "assets/Ground/meadow.json",
  });
  expect(zip["assets/Ground/meadow.png"]).toBeDefined();
  expect(
    JSON.parse(strFromU8(zip["assets/Ground/meadow.json"])).meta.image,
  ).toBe("meadow.png");
});

test("folder history and scoped search", async ({ page }) => {
  await openBrowser(page);
  const tree = page.getByRole("navigation", { name: "Project folders" });
  await tree.getByTitle("assets", { exact: true }).click();
  await tree.getByTitle("scripts", { exact: true }).click();
  await page.getByTitle("Back in project").click();
  await expect(page.getByTitle("Open Runner.ts")).toHaveCount(0);
  await page.getByTitle("Forward in project").click();
  await page.getByLabel("Search project").fill("scripts/runner");
  await expect(page.getByTitle("Open Runner.ts")).toHaveCount(1);
  await page
    .getByRole("group", { name: "Project path" })
    .getByText("Project", { exact: true })
    .click();
  await expect(
    page.getByRole("group", { name: "Project path" }).getByText("scripts"),
  ).toHaveCount(0);
});

test("context actions duplicate and rename a file", async ({ page }) => {
  await openBrowser(page);
  await page
    .getByTitle("Double-click to open atlas Meadow")
    .click({ button: "right" });
  const menu = page.getByRole("group", { name: "Project actions" });
  await menu.getByText("Duplicate").click();
  await page.getByLabel("Project item name").fill("Garden");
  await page.getByLabel("Project item name").press("Enter");
  await page
    .getByTitle("Double-click to open atlas Garden")
    .click({ button: "right" });
  await menu.getByText("Rename").click();
  await page.getByLabel("Project item name").fill("Garden2");
  await page.getByLabel("Project item name").press("Enter");
  await expect(
    page.getByTitle("Double-click to open atlas Garden2"),
  ).toBeVisible();
});

test("selected sheet exposes project identity, atlas paths and users", async ({
  page,
}) => {
  await openBrowser(page);
  await page.getByTitle("Double-click to open atlas Meadow").click();
  const info = page.getByRole("region", { name: "Asset details" });
  await expect(info).toContainText("meadow");
  await expect(info).toContainText("assets/meadow.json");
  await expect(info).toContainText("assets/meadow.png");
  await expect(info).toContainText("Used in Night Relay");
  await page.getByTitle("Close asset details").click();
  await expect(info).toHaveCount(0);
});

test("relink missing media at the original path", async ({ page }) => {
  await openBrowser(page);
  const base = "example-projects/infinite-runner/";
  const manifest = "demo.project.orbit";
  const files = { [manifest]: await readFile(base + manifest) };
  for (const path of JSON.parse(files[manifest]).files)
    files[path] = await readFile(base + path);
  const image = files["assets/meadow.png"];
  delete files["assets/meadow.png"];
  await page
    .locator('input[accept=".zip"]')
    .setInputFiles({
      name: "broken.zip",
      mimeType: "application/zip",
      buffer: Buffer.from(zipSync(files)),
    });
  const dialog = page.getByRole("dialog");
  await dialog
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  await page
    .getByLabel("Replace assets/meadow.png")
    .setInputFiles({
      name: "replacement.png",
      mimeType: "image/png",
      buffer: image,
    });
  await dialog.getByRole("button", { name: "Relink", exact: true }).click();
  await expect(page.getByText(/Files relinked/)).toBeVisible();
});
