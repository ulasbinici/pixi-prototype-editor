import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});
for (const name of ["browser-lab", "infinite-runner", "gameplay-lab"]) {
  test("Build and play web ZIP " + name, async ({ page, context }) => {
    test.setTimeout(60000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await context.route("http://localhost/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      return route.fulfill({
        path: "dist" + (path === "/" ? "/index.html" : path),
      });
    });
    await page.goto("http://localhost/");
    await page
      .locator("input[webkitdirectory]")
      .setInputFiles("example-projects/" + name);
    await page
      .getByRole("dialog")
      .getByText("Open project", { exact: true })
      .last()
      .click();
    await page.locator(".menus summary").filter({ hasText: "Project" }).click();
    await page.getByText("Build Web Game…").click();
    await page.getByLabel("Title", { exact: true }).fill("Web Test");
    const wait = page.waitForEvent("download", { timeout: 18000 });
    await page.getByText("Build Web ZIP").click();
    const zip = unzipSync(await readFile(await (await wait).path()));
    await expect(page.getByText("Build report")).toBeVisible();
    expect(zip["index.html"]).toBeTruthy();
    const config = JSON.parse(Buffer.from(zip["game.json"]).toString());
    expect(config.title).toBe("Web Test");
    const inventory = JSON.parse(
      await readFile("dist/player/inventory.json", "utf8"),
    );
    for (const [path, key] of Object.entries(inventory))
      expect(path in zip).toBe(key === "base" || config.modules.includes(key));
    expect(Object.keys(zip).some((k) => k.endsWith(".ts"))).toBeFalsy();
    await page.route("http://localhost/test/**", (route) => {
      const key = decodeURIComponent(
        new URL(route.request().url()).pathname.slice(6),
      );
      const body = zip[key];
      if (!body) {
        errors.push(key);
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({
        body: Buffer.from(body),
        contentType: key.endsWith(".html")
          ? "text/html"
          : key.endsWith(".js")
            ? "text/javascript"
            : key.endsWith(".png")
              ? "image/png"
              : "application/octet-stream",
      });
    });
    await page.goto("http://localhost/test/index.html");
    await page.locator("main button").click({ timeout: 10000 });
    await expect(page.locator("canvas")).toBeVisible();
    await page.keyboard.press("Space");
    await page.mouse.click(300, 300);
    await page.waitForTimeout(500);
    await expect(page.locator("main")).toBeHidden();
    expect(errors).toEqual([]);
  });
}
