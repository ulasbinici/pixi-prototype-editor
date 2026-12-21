import type { Asset, Region } from "@orbit/core";

// Six independently addressable cells on one transparent texture.
export function spaceKit() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const c = canvas.getContext("2d")!;
  const frames: Region[] = [];
  const navy = "#232052",
    ice = "#f8fbff",
    shade = "#a8bcea",
    pink = "#ff5074",
    cyan = "#46eafb",
    gold = "#ffb843";
  function cell(name: string, paint: () => void) {
    const x = (frames.length % 3) * 256,
      y = Math.floor(frames.length / 3) * 256;
    frames.push({
      name: name + ".png",
      x,
      y,
      w: 256,
      h: 256,
      width: 256,
      height: 256,
      ox: 0,
      oy: 0,
      rotated: false,
    });
    c.save();
    c.translate(x + 128, y + 128);
    paint();
    c.restore();
  }
  function gradient(top: string, bottom: string, y = -80, end = 80) {
    const g = c.createLinearGradient(0, y, 0, end);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string | CanvasGradient,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fill();
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function path(d: string, color: string | CanvasGradient) {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  }
  cell("Astronaut", () => {
    c.rotate(0.22);
    rect(-59, -13, 117, 79, 15, shade);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.save();
      c.translate(25, 49);
      c.rotate(-0.26);
      rect(-16, -6, 34, 63, 14, shade);
      rect(-13, -5, 24, 50, 12, ice);
      rect(-16, 33, 34, 8, 2, pink);
      rect(-17, 46, 39, 14, 6, navy);
      c.restore();
      c.translate(41, 15);
      c.rotate(side === 1 ? -0.32 : 0.8);
      rect(0, -14, 64, 30, 15, shade);
      rect(0, -14, 63, 21, 11, ice);
      rect(38, -14, 9, 30, 2, pink);
      oval(61, 0, 15, 14, navy);
      oval(55, -11, 6, 8, navy);
      c.restore();
    }
    rect(-46, -16, 92, 88, 22, shade);
    rect(-44, -18, 82, 81, 20, ice);
    rect(-29, 14, 59, 32, 8, navy);
    rect(-22, 20, 25, 9, 3, cyan);
    oval(14, 25, 5, 5, pink);
    rect(-22, 34, 42, 5, 2, shade);
    rect(-77, -65, 154, 45, 14, pink);
    oval(0, -48, 70, 63, gradient(ice, shade, -91, 8));
    oval(-4, -51, 63, 55, ice);
    oval(3, -47, 56, 45, navy);
    oval(4, -49, 51, 39, gradient("#142259", "#258ae4", -72, -10));
    path("M-37 -24 Q3 -51 49 -36 Q32 5 -24 -18Z", "#39e1ed");
    path("M-39 -55 Q-35 -80 3 -80 Q-16 -72 -24 -55Z", ice);
    oval(18, -73, 6, 4, ice);
  });
  cell("Asteroid", () => {
    path(
      "M-104 -14 L-72 -76 -21 -105 48 -89 98 -40 111 15 68 85 7 109 -66 83 -106 40Z",
      gradient("#e2b6a4", "#65528b"),
    );
    path("M-104 -14 L-72 -76 -21 -105 48 -89 3 -82 -59 -54Z", "#ffe0bd");
    path(
      "M-106 40 L-48 61 22 66 76 24 98 -40 111 15 68 85 7 109 -66 83Z",
      "#50416f",
    );
    path("M-66 83 L-48 61 22 66 7 109Z", "#77609b");
    for (const [x, y, r] of [
      [-42, -24, 29],
      [35, -51, 17],
      [41, 14, 23],
      [-27, 38, 12],
      [-78, 18, 7],
      [1, -62, 6],
    ]) {
      oval(x, y + 5, r, r * 0.78, "#edb49e");
      oval(x, y, r, r * 0.78, "#57416c");
      oval(x + 2, y + 5, r * 0.82, r * 0.54, "#88678b");
    }
  });
  cell("Comet", () => {
    path(
      "M-92 8 Q-50 -37 111 -106 L49 -42 106 -71 43 -3 74 -18 Q9 72 -24 92Z",
      gradient("#ff326b", "#ff922e"),
    );
    oval(-48, 45, 61, 61, "#ff962b");
    path("M-82 19 L60 -61 10 -4 53 -23 -13 72Z", "#ffe46a");
    oval(-48, 45, 50, 50, "#ffe46a");
    oval(-48, 45, 37, 37, "#fff8cf");
    oval(-63, 32, 10, 9, ice);
    oval(78, 8, 7, 7, gold);
    oval(10, -76, 5, 5, gold);
  });
  cell("Satellite", () => {
    c.rotate(-0.39);
    rect(-90, -5, 180, 12, 5, shade);
    for (const x of [-116, 46]) {
      rect(x, -35, 70, 70, 5, cyan);
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++)
          rect(
            x + 4 + j * 21,
            -31 + k * 21,
            19,
            19,
            1,
            k === 0 ? "#5986ff" : "#3c47bb",
          );
    }
    rect(-32, -48, 64, 108, 12, gold);
    rect(-26, -43, 44, 96, 8, "#ffda69");
    rect(-32, -22, 64, 16, 4, navy);
    rect(-32, 25, 64, 11, 3, navy);
    rect(-4, -99, 8, 61, 3, shade);
    oval(0, -100, 10, 10, pink);
    path("M-59 -79 Q0 5 59 -79Z", shade);
    oval(0, -79, 59, 9, ice);
    oval(0, 61, 25, 11, navy);
    oval(0, 62, 15, 6, cyan);
  });
  cell("UFO", () => {
    c.rotate(0.17);
    oval(0, 31, 84, 42, navy);
    oval(0, 54, 52, 22, cyan);
    oval(0, 57, 33, 12, ice);
    oval(0, 23, 114, 35, "#6752ba");
    oval(0, 9, 114, 34, "#b897ff");
    oval(0, 0, 71, 13, navy);
    path(
      "M-67 0 C-67 -110 67 -110 67 0 Q0 24 -67 0",
      gradient(cyan, "#4373ce", -80, 4),
    );
    oval(0, -20, 34, 30, "#94fa83");
    oval(-14, -22, 7, 11, navy);
    oval(14, -22, 7, 11, navy);
    path("M-55 -30 Q-49 -67 -10 -68 Q-34 -56 -40 -30Z", ice);
    for (const x of [-86, -46, 0, 46, 86])
      oval(x, 32 - (x * x) / 530, 9, 6, "#fff19a");
  });
  cell("Nova", () => {
    path(
      "M0 -113 L29 -33 99 -52 58 9 101 56 28 41 0 113 -27 41 -99 56 -59 8 -99 -52 -28 -33Z",
      gradient("#fff98c", "#ff7549"),
    );
    path(
      "M0 -85 L16 -16 62 -32 29 6 58 33 14 24 0 80 -14 24 -58 33 -29 6 -62 -32 -16 -16Z",
      "#fffbd9",
    );
    for (const [x, y] of [
      [-68, -84],
      [70, 78],
      [81, -91],
      [-83, 87],
    ]) {
      c.save();
      c.translate(x, y);
      path("M0 -17 Q1 -1 12 0 Q1 1 0 17 Q-1 1 -12 0 Q-1 -1 0 -17", gold);
      c.restore();
    }
  });
  const asset: Asset = {
    id: "space-kit",
    name: "Space Kit",
    path: "assets/space-kit.png",
    frames,
  };
  return { asset, src: canvas.toDataURL() };
}
