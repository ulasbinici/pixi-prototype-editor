import { playback } from "@orbit/core";
import { effects } from "./effects";
import type { Scene, Item } from "@orbit/core";
import { spaceKit } from "./space-kit";
export const uid = () => crypto.randomUUID();
export const blank = (): Scene => ({
  version: 1,
  name: "Untitled",
  width: 1280,
  height: 720,
  background: "#10132f",
  assets: [],
  items: [],
  clips: [],
});
export function sprite(
  asset: string,
  name: string,
  x: number,
  y: number,
): Item {
  return {
    id: uid(),
    asset,
    name,
    x,
    y,
    scale: 1,
    rotation: 0,
    alpha: 1,
    anchorX: 0.5,
    anchorY: 0.5,
    tint: "#ffffff",
    blend: "normal",
    visible: true,
    locked: false,
  };
}
export function demo() {
  const s = blank();
  s.name = "Lunar Drift";
  const images = new Map<string, string>();
  function draw(
    name: string,
    w: number,
    h: number,
    x: number,
    y: number,
    paint: (c: CanvasRenderingContext2D) => void,
  ) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    paint(el.getContext("2d")!);
    const id = uid();
    images.set(id, el.toDataURL());
    s.assets.push({
      id,
      name: name + ".png",
      path: "assets/" + name.toLowerCase() + ".png",
    });
    const i = sprite(id, name, x, y);
    s.items.push(i);
    return i;
  }
  function disk(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: string | CanvasGradient,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  draw("Nebula", 1280, 720, 640, 360, (c) => {
    const g = c.createRadialGradient(230, 690, 0, 250, 650, 1060);
    g.addColorStop(0, "#6843bf");
    g.addColorStop(0.56, "#29205d");
    g.addColorStop(1, "#0c1130");
    c.fillStyle = g;
    c.fillRect(0, 0, 1280, 720);
    let seed = 33;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 430; i++) {
      const x = rand() * 1280,
        y = rand() * 720,
        r = rand() ** 4 * 2.3 + 0.5;
      c.globalAlpha = 0.3 + rand() * 0.7;
      disk(c, x, y, r, "#eefaff");
      if (i % 23 === 0) {
        c.save();
        c.translate(x, y);
        c.fillStyle = "#fff4cb";
        c.fill(
          new Path2D("M0 -14 Q1 -1 10 0 Q1 1 0 14 Q-1 1 -10 0 Q-1 -1 0 -14"),
        );
        c.restore();
      }
    }
  }).locked = true;
  function planet(c: CanvasRenderingContext2D, colors: string[]) {
    c.translate(350, 220);
    c.rotate(-0.34);
    const g = c.createLinearGradient(0, -186, 0, 186);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    disk(c, 0, 0, 186, g);
    c.save();
    c.clip();
    for (const [y, w] of [
      [-119, 12],
      [-90, 38],
      [-53, 7],
      [12, 20],
      [84, 48],
      [123, 9],
    ]) {
      c.beginPath();
      c.moveTo(-190, y);
      c.quadraticCurveTo(0, y + 55, 190, y);
      c.lineWidth = w;
      c.strokeStyle = "#fff4e72d";
      c.stroke();
    }
    const shade = c.createRadialGradient(-80, -90, 20, -70, -65, 260);
    shade.addColorStop(0, "#ffffff25");
    shade.addColorStop(0.65, "#32096700");
    shade.addColorStop(1, "#27075080");
    disk(c, 0, 0, 186, shade);
    c.restore();
  }
  draw("Horizon", 700, 440, 165, 712, (c) =>
    planet(c, ["#67ecff", "#4671ef", "#482190"]),
  ).scale = 1.48;
  draw("Saturn", 700, 440, 949, 280, (c) => {
    function ring(start: number, end: number) {
      for (const [r, w, col] of [
        [324, 5, "#ffb59b"],
        [298, 28, "#ffdaa7"],
        [266, 9, "#fd8d99"],
      ] as const) {
        c.beginPath();
        c.ellipse(0, 0, r, r * 0.22, 0, start, end);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke();
      }
    }
    c.save();
    c.translate(350, 220);
    c.rotate(-0.34);
    ring(Math.PI, Math.PI * 2);
    c.restore();
    planet(c, ["#fff0a1", "#ff9866", "#ed5185", "#682eb3"]);
    ring(0, Math.PI);
  });
  const moon = draw("Moon", 700, 440, 1080, 612, (c) =>
    planet(c, ["#abfff2", "#40adc8", "#5453cf"]),
  );
  moon.scale = 0.26;
  const rocket = draw("Rocket", 256, 256, 477, 318, (c) => {
    c.translate(128, 128);
    c.rotate(0.93);
    function shape(d: string, color: string) {
      c.fillStyle = color;
      c.fill(new Path2D(d));
    }
    shape("M-19 52 Q-29 93 0 142 Q30 90 19 52Z", "#ff6a43");
    shape("M-12 52 Q-14 88 0 116 Q15 88 12 52Z", "#ffe795");
    shape("M-28 0 Q-74 19 -67 82 L-27 48 H27 L67 82 Q74 19 28 0Z", "#ff526b");
    shape("M-22 39 H22 L28 68 H-28Z", "#474374");
    shape("M0 -116 Q-72 -48 -28 51 H28 Q72 -48 0 -116Z", "#faf7ff");
    shape("M0 -116 Q37 -30 4 51 H28 Q72 -48 0 -116Z", "#b4c5ef");
    shape("M0 -116 Q-20 -97 -31 -65 Q0 -55 31 -65 Q20 -97 0 -116Z", "#ff526b");
    disk(c, 0, -21, 27, "#292951");
    disk(c, 0, -21, 20, "#26cbec");
    disk(c, -6, -28, 7, "#abfcff");
    shape("M0 14 Q-14 29 0 80 Q14 29 0 14", "#ff526b");
  });
  s.clips.push(
    {
      id: uid(),
      target: rocket.id,
      field: "x",
      to: 830,
      start: 0,
      duration: 2,
      ease: "power2.inOut",
    },
    {
      id: uid(),
      target: rocket.id,
      field: "y",
      to: 155,
      start: 0,
      duration: 2,
      ease: "sine.inOut",
    },
  );
  const kit = spaceKit();
  s.assets.push(kit.asset);
  images.set(kit.asset.id, kit.src);
  const fx = effects();
  s.assets.push(fx.asset);
  images.set(fx.asset.id, fx.src);
  s.items.splice(s.items.indexOf(moon), 0, {
    ...sprite(fx.asset.id, "Warp Gate", 710, 163),
    frame: fx.asset.animations!.Coin[0],
    playback: {
      ...playback("Coin"),
      cues: [
        { time: 1, name: "Sparkle", speed: 2 },
        { time: 1.5, name: "Portal", speed: 1 },
      ],
    },
  });
  return { s, images };
}
