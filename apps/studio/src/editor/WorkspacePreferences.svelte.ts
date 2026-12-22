export const baseGrid = {
  width: 64,
  height: 64,
  x: 0,
  y: 0,
  major: 4,
  subdivisions: 1,
};
type Grid = typeof baseGrid;
const defaults = {
  grid: false,
  snap: false,
  rulers: false,
  guides: true,
  selectGroups: false,
  skipTiles: false,
  contained: false,
  snapGuides: true,
  bounds: true,
  gizmos: true,
  cameras: true,
  emitters: true,
  sounds: true,
  smart: false,
  dots: false,
  color: "#bccde0",
  accent: "#68dfcc",
  opacity: 18,
  angle: 15,
};
const key = "orbit.studio.preferences.v1";
function load() {
  const prefs = { ...defaults };
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
    for (const k of Object.keys(prefs) as (keyof typeof prefs)[]) {
      const v = stored[k];
      if (
        typeof v === typeof prefs[k] &&
        (typeof v !== "string" || /^#[a-f0-9]{6}$/i.test(v)) &&
        (typeof v !== "number" || (v > 0 && v <= 180))
      )
        Object.assign(prefs, { [k]: v });
    }
  } catch {}
  return prefs;
}
export function createPreferences() {
  let prefs = $state(load()),
    grid = $state({ ...baseGrid });
  $effect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(prefs));
    } catch {}
  });
  function set(data?: Partial<Grid>) {
    grid = { ...baseGrid };
    for (const k of Object.keys(grid) as (keyof Grid)[]) {
      const n = data?.[k];
      if (
        n !== undefined &&
        Number.isFinite(n) &&
        Math.abs(n) <= 100000 &&
        (k === "x" || k === "y" || n >= 1)
      )
        grid[k] = n;
    }
  }
  function round(value: number, axis: "x" | "y") {
    const step = grid[axis === "x" ? "width" : "height"] / grid.subdivisions;
    return grid[axis] + Math.round((value - grid[axis]) / step) * step;
  }
  return {
    layout: {} as Partial<Record<string, number>>,
    get prefs() {
      return prefs;
    },
    get grid() {
      return grid;
    },
    set,
    round,
    reset() {
      prefs = { ...defaults };
      set();
    },
  };
}
