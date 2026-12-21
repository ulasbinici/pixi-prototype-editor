export type Point = { x: number; y: number };
export type Knot = Point & { incoming?: Point; outgoing?: Point };
export const pathEases = [
  "none",
  "power1.inOut",
  "power2.inOut",
  "sine.inOut",
  "power2.out",
] as const;
export type Motion = {
  preset?: { name: string; params: Record<string, number> };
  points: Knot[];
  closed: boolean;
  duration: number;
  start: number;
  ease: (typeof pathEases)[number];
  repeat: number;
  yoyo: boolean;
  orient: boolean;
  offset: number;
};
export function newMotion(): Motion {
  return {
    points: [{ x: 0, y: 0 }],
    closed: false,
    duration: 2,
    start: 0,
    ease: "none",
    repeat: 0,
    yoyo: false,
    orient: false,
    offset: 0,
  };
}
export function validateMotion(m: Motion) {
  const valid = (p: Point) => p && Number.isFinite(p.x) && Number.isFinite(p.y);
  if (
    (m.preset !== undefined &&
      (!m.preset ||
        typeof m.preset.name !== "string" ||
        !m.preset.params ||
        typeof m.preset.params !== "object" ||
        Array.isArray(m.preset.params) ||
        !Object.values(m.preset.params).every(Number.isFinite))) ||
    !Array.isArray(m.points) ||
    !m.points.length ||
    m.points.length > 4096 ||
    !m.points.every(
      (p) =>
        valid(p) &&
        [p.incoming, p.outgoing].every((h) => h === undefined || valid(h)),
    ) ||
    m.points[0].x !== 0 ||
    m.points[0].y !== 0 ||
    ![m.duration, m.start, m.offset].every(Number.isFinite) ||
    m.duration <= 0 ||
    m.start < 0 ||
    !Number.isInteger(m.repeat) ||
    m.repeat < -1 ||
    m.repeat > 999 ||
    !pathEases.includes(m.ease) ||
    ![m.closed, m.orient, m.yoyo].every((v) => typeof v === "boolean")
  )
    throw Error("Invalid motion path");
}
export function pathData(m: Motion) {
  const xy = (p: Point) => p.x + "," + p.y;
  const points = m.closed ? [...m.points, m.points[0]] : m.points;
  return (
    "M0,0" +
    points
      .slice(1)
      .map((b, i) => {
        const a = points[i];
        return a.outgoing || b.incoming
          ? " C" + xy(a.outgoing ?? a) + " " + xy(b.incoming ?? b) + " " + xy(b)
          : " L" + xy(b);
      })
      .join("") +
    (m.closed ? " Z" : "")
  );
}
