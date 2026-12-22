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
