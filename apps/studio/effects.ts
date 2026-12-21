import type { Asset, Region } from "@orbit/core";

export function effects() {
  const canvas = document.createElement("canvas");
  const count = 12,
    size = 160,
    tau = Math.PI * 2;
  const names = ["Coin", "Explosion", "Flame", "Sparkle", "Portal"];
  canvas.width = size * count;
  canvas.height = size * names.length;
  const c = canvas.getContext("2d")!,
    frames: Region[] = [],
    animations: Record<string, string[]> = {};
  function ellipse(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fill();
  }
  function spark(x: number, y: number, r: number, color: string) {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    c.fillStyle = color;
    c.fill(
      new Path2D(
        "M0 -1 Q.06 -.06 .72 0 Q.06 .06 0 1 Q-.06 .06 -.72 0 Q-.06 -.06 0 -1",
      ),
    );
    c.restore();
  }
  names.forEach((name, row) => {
    animations[name] = [];
    for (let i = 0; i < count; i++) {
      const x = i * size,
        y = row * size,
        t = i / count,
        a = t * tau;
      const filename = name + "_" + String(i + 1).padStart(2, "0") + ".png";
      frames.push({
        name: filename,
        x,
        y,
        w: size,
        h: size,
        width: size,
        height: size,
        ox: 0,
        oy: 0,
        rotated: false,
      });
      animations[name].push(filename);
      c.save();
      c.translate(x + 80, y + 80);
      if (name === "Coin") {
        const w = 58 * Math.abs(Math.cos(a)),
          d = 9 * Math.sin(a);
        ellipse(0, 0, w + Math.abs(d), 61, "#c76018");
        ellipse(d, 0, w + 1, 61, "#ffe467");
        c.translate(d, 0);
        c.scale(Math.max(0.01, w / 58), 1);
        ellipse(0, 0, 48, 51, "#ef9220");
        ellipse(0, 3, 45, 46, "#ffb72e");
        c.fillStyle = "#fff7ae";
        c.fill(
          new Path2D(
            "M0 -35L11 -12 35 -10 17 7 21 31 0 19 -21 31 -17 7 -35 -10 -11 -12Z",
          ),
        );
        spark(-31, -39, 12 + 7 * Math.cos(a), "white");
      } else if (name === "Explosion") {
        const u = (i + 1) / 12;
        for (let j = 0; j < 12; j++) {
          const b = (j * tau) / 12,
            r = 62 * Math.sqrt(u) * (j % 2 ? 0.76 : 1);
          const k = 28 * Math.sin(Math.PI * u) ** 0.8 + 1;
          ellipse(
            r * Math.cos(b),
            r * Math.sin(b),
            k * 0.74,
            k * 0.74,
            j % 2 ? "#ffbf37" : "#ff5a37",
          );
        }
        ellipse(0, 0, 48 * (1 - u), 48 * (1 - u), "#fff699");
        spark(0, 0, 70 * (1 - u), "white");
      } else if (name === "Flame") {
        for (let j = 0; j < 3; j++) {
          c.save();
          c.translate(0, -46);
          c.scale(1 - 0.26 * j, 1 - 0.25 * j);
          c.beginPath();
          c.moveTo(-35, 0);
          c.quadraticCurveTo(-25, -20, 35, 0);
          c.bezierCurveTo(
            45,
            38,
            15,
            64,
            14 * Math.sin(a),
            110 + 12 * Math.cos(3 * a),
          );
          c.quadraticCurveTo(-39, 52, -35, 0);
          c.fillStyle = ["#ff4161", "#ff9e24", "#fff7bc"][j];
          c.fill();
          c.restore();
        }
      } else if (name === "Sparkle") {
        c.rotate(0.25 * Math.sin(a));
        spark(0, 0, 48 + 24 * Math.cos(a), "#ffc75a");
        spark(0, 0, 34 + 19 * Math.cos(a), "white");
        spark(40, -33, 15 - 10 * Math.cos(a), "#8ffbff");
        spark(-41, 33, 18 - 10 * Math.cos(a), "#9ef9ff");
      } else {
        c.rotate(a / 3);
        ellipse(0, 0, 54, 54, "#302066");
        for (let j = 0; j < 6; j++) {
          c.rotate(tau / 6);
          c.beginPath();
          c.moveTo(12, 0);
          c.bezierCurveTo(55, -10, 80, 25, 20, 64);
          c.strokeStyle = j % 2 ? "#9372ff" : "#48eee2";
          c.lineWidth = 9;
          c.lineCap = "round";
          c.stroke();
        }
      }
      c.restore();
    }
  });
  const asset: Asset = {
    id: "orbit-fx",
    name: "Orbit FX",
    path: "assets/orbit-fx.png",
    frames,
    animations,
  };
  return { asset, src: canvas.toDataURL() };
}
