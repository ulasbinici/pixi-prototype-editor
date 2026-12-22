import { test, expect } from "@playwright/test";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { build } from "vite";
test.use({
  launchOptions: { channel: "chrome", args: ["--enable-unsafe-swiftshader"] },
});
test("Package Manager controls standalone build dependencies", async ({
  page,
}, info) => {
  test.setTimeout(60000);
  await page.route("http://localhost/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: "dist" + (path === "/" ? "/index.html" : path),
    });
  });
  await page.goto("http://localhost/");
  for (const mode of ["lite", "audio", "physics"]) {
    const audio = mode !== "lite",
      physics = mode === "physics";
    await page.locator(".menus summary").filter({ hasText: "Project" }).click();
    await page.getByRole("button", { name: "Package Manager" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder("Search packages").fill("audio");
    if (mode === "audio") await dialog.getByText("Enable Audio").click();
    await expect(
      dialog.getByText(audio ? "Disable Audio" : "Enable Audio"),
    ).toBeVisible();
    if (physics) {
      await dialog.getByPlaceholder("Search packages").fill("Rapier");
      await dialog.getByText("Enable Rapier2D").click();
      await expect(dialog.getByText("Disable Rapier2D")).toBeVisible();
    }
    await dialog.getByLabel("Close").click();
    await page.locator(".menus summary").filter({ hasText: "Project" }).click();
    const event = page.waitForEvent("download");
    await page.getByText("Export Developer ZIP").click();
    const files = unzipSync(await readFile(await (await event).path()));
    const deps = JSON.parse(strFromU8(files["package.json"])).dependencies;
    expect(Boolean(deps["@pixi/sound"])).toBe(audio);
    expect(deps["@esotericsoftware/spine-pixi-v8"]).toBeUndefined();
    expect(Boolean(deps["@dimforge/rapier2d-compat"])).toBe(physics);
    const root = info.outputPath(mode);
    for (const [path, data] of Object.entries(files)) {
      const dest = join(root, path);
      await mkdir(dirname(dest), { recursive: true });
      await writeFile(dest, data);
    }
    const result = await build({
      root,
      logLevel: "error",
      build: { write: false },
    });
    const ids = result.output
      .flatMap((chunk) => Object.keys(chunk.modules ?? {}))
      .join(" ")
      .replaceAll("\\", "/");
    expect(ids.includes("@dimforge/rapier2d-compat")).toBe(physics);
    expect(ids.includes("@pixi/sound")).toBe(audio);
    expect(ids).not.toContain("@esotericsoftware");
  }
});
