export type Axis = "x" | "y";
export type Guide = { axis: Axis; value: number };

export class Guides {
  lines = $state<Guide[]>([]);
  remove(line: Guide) {
    this.lines = this.lines.filter((g) => g !== line);
  }
  nearest(axis: Axis, value: number, tolerance: number) {
    let best: number | undefined;
    for (const line of this.lines) {
      const distance = Math.abs(line.value - value);
      if (line.axis === axis && distance <= tolerance) {
        best = line.value;
        tolerance = distance;
      }
    }
    return best;
  }
}

type Box = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  x: number;
  y: number;
};
function points(box: Box, axis: Axis) {
  return axis === "x"
    ? [box.left, box.x, box.right]
    : [box.top, box.y, box.bottom];
}
// Snapshot stationary bounds once at pointer-down, before the first edit.
export function smartAlignment(active: Box, others: Box[]) {
  const targets = {
    x: others.flatMap((b) => points(b, "x")),
    y: others.flatMap((b) => points(b, "y")),
  };
  return (axis: Axis, delta: number, threshold: number) => {
    let best: { value: number; adjust: number } | undefined;
    for (const point of points(active, axis)) {
      for (const value of targets[axis]) {
        const adjust = value - point - delta;
        if (Math.abs(adjust) <= threshold) {
          threshold = Math.abs(adjust);
          best = { value, adjust };
        }
      }
    }
    return best;
  };
}
