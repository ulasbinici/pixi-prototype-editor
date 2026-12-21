import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { assetManifest, blank } from "@orbit/core";
import { unzipSync, strFromU8 } from "fflate";
test("manifest deduplicates generated aliases and rejects duplicate explicit aliases", () => {
  const s = blank();
  s.assets = ["one", "two"].map((id) => ({
    name: "rocket.png",
    id,
    path: "assets/" + id + ".png",
  }));
  expect(assetManifest(s).map((a) => a.alias)).toEqual(["rocket", "rocket-2"]);
  s.assets.forEach((a) => (a.alias = "same"));
  expect(() => assetManifest(s)).toThrow(/unique/);
});
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});
test("custom font library and manifest round trip", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });

  await page.goto("http://localhost/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByText("Import font", { exact: true }).click();
  await (
    await chooser
  ).setFiles(
    "node_modules/monaco-editor/esm/vs/base/browser/ui/codicons/codicon/codicon.ttf",
  );
  const card = page.getByTitle("Drag text with codicon");
  await expect(card).toBeVisible();
  await expect(page.locator(".row .name")).toHaveCount(0);
  await card.dragTo(page.locator(".viewport"));
  await expect(
    page.getByLabel("Font family").locator("option:checked"),
  ).toHaveText("codicon");
  const manifest = page.getByRole("button", { name: "Manifest", exact: true });
  await manifest.click();
  const alias = page.getByLabel("Alias for codicon");
  await alias.fill("icons");
  await alias.press("Tab");
  await expect(page.locator("tbody")).toContainText("Text");
  const download = page.waitForEvent("download");
  await page.getByTitle("Save project ZIP").click();
  const buffer = await readFile(await (await download).path());
  const zip = unzipSync(buffer);
  const font = JSON.parse(strFromU8(zip["scene.json"])).fonts[0];
  expect(font.alias).toBe("icons");
  expect(zip[font.path].length).toBeGreaterThan(100);
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: "custom.zip", mimeType: "application/zip", buffer });
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();
  await expect(
    page.getByLabel("Font family").locator("option:checked"),
  ).toHaveText("codicon");
  expect(errors).toEqual([]);
});
