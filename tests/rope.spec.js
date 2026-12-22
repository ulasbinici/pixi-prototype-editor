import { check, createPrefab, placePrefab } from "@orbit/core";
import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});
test("edit a mesh rope and add a new one", async ({ page }) => {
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
    .setInputFiles("example-projects/particle-tail");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open project", exact: true })
    .click();

  await page.getByRole("button", { name: "Project", exact: true }).click();
  await page.getByRole("button", { name: "Filter project files" }).click();
  await page.getByRole("checkbox", { name: "Scripts", exact: true }).check();
  await page.keyboard.press("Escape");
  await page.locator(".assets button[title^='Open ']").first().click();
  await expect(page.locator(".diagnostic")).toContainText("No errors", {
    timeout: 10000,
  });
  await page.getByTitle("Play continuously / Pause").click();
  await page.getByRole("dialog").getByText("Trust and run").click();
  await expect(page.locator("iframe")).toHaveCount(1);
  await page.getByTitle("Stop", { exact: true }).click();
  await page.getByRole("button", { name: "Timeline", exact: true }).click();
  const ruler = page.getByLabel("Scrub timeline");
  await ruler.click({
    position: { x: (await ruler.boundingBox()).width / 3, y: 8 },
  });
  await page.locator(".stage").screenshot({ path: "test-results/tail.png" });
  await page.locator(".row .name").filter({ hasText: "Rainbow Rope" }).click();
  const mode = page.getByRole("combobox", { name: "Mode", exact: true });
  await expect(mode).toHaveValue("Trail");
  for (const m of ["Follow Path", "Reveal", "Static"])
    await mode.selectOption(m);
  await expect(
    page.locator(".timeline").getByTitle("Add keyframe: Progress"),
  ).toBeVisible();
  await page.getByTitle("Add Mesh Rope").click();
  await expect(page.getByRole("toolbar", { name: "Path tools" })).toBeVisible();
  await page.getByRole("button", { name: "Arc", exact: true }).click();
  await expect(page.getByLabel("Segments", { exact: true })).toHaveValue("120");
  expect(errors).toEqual([]);
});

test("a shooting star prefab resolves both ropes inside each copy", async () => {
  const scene = JSON.parse(
    await readFile(
      "example-projects/particle-tail/scenes/shooting-star.scene.orbit",
      "utf8",
    ),
  );
  const p = createPrefab(scene, "Shooting Star");
  const root = placePrefab(scene, p.id, 50, 70);
  check(scene);
  const children = scene.items.filter((n) => n.parent === root);
  const flight = children.find((n) => n.name === "Flight");
  expect(children.filter((n) => n.rope).map((n) => n.rope.source)).toEqual([
    flight.id,
    flight.id,
  ]);
});
