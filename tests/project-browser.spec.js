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
