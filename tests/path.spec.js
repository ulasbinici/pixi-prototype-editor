import { test, expect } from "@playwright/test";
import { newMotion, pathData, validateMotion } from "@orbit/core";
test("motion export preserves handles and rejects invalid timing", () => {
  const m = newMotion();
  m.points.push({ x: 100, y: 50, incoming: { x: 80, y: 0 } });
  expect(pathData(m)).toBe("M0,0 C0,0 80,0 100,50");
  expect(() => validateMotion({ ...m, duration: 0 })).toThrow();
});
