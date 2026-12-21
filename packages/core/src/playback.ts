export const modes = {
  once: "Play once",
  loop: "Loop",
  yoyo: "Yoyo once",
  pingPong: "Yoyo loop",
};
export type Mode = keyof typeof modes;
export function playbackMode(
  p: { loop: boolean; pingPong: boolean },
  mode?: Mode,
) {
  const value =
    mode ??
    (p.pingPong ? (p.loop ? "pingPong" : "yoyo") : p.loop ? "loop" : "once");
  return {
    value,
    loop: value === "loop" || value === "pingPong",
    pingPong: value === "pingPong" || value === "yoyo",
  };
}
