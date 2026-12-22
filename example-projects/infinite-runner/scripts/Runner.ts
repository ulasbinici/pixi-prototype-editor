import { defineComponent, spine, audio, textObject } from "orbit";

// Alternate artwork is laid out below the track for editing.
const patterns = [
  { name: "Block", shelfX: 0, half: 60, top: 138 },
  { name: "Twin", shelfX: -280, half: 135, top: 112 },
  { name: "Mine", shelfX: 0, half: 76, top: 164 },
  { name: "Laser", shelfX: 280, half: 37, top: 216 },
];
class Run {
  types = [0, 1, 2];
  elapsed = 0;
  next(previous: number) {
    return (
      (previous + 1 + Math.floor(Math.random() * (patterns.length - 1))) %
      patterns.length
    );
  }
  started = false;
  lost = false;
  distance = 0;
  lastMetres = -1;
  height = 0;
  velocity = 0;
  gates = [1400, 2900, 4400];
  roads = [0, 480, 960, 1440, 1920];
  tiles = [0, 1, 2, 0, 1];
}

export default defineComponent({
  name: "Runner",
  category: "Gameplay",
  properties: { actor: spine(), jumpSound: audio(), scoreText: textObject() },
  onStart(ctx) {
    ctx.state.run = new Run();
  },
  onKeyDown(ctx, key) {
    if (key !== " " && key !== "ArrowUp") return;
    let run = ctx.state.run as Run;
    if (run.lost || !run.started) {
      run = new Run();
      ctx.state.run = run;
      run.started = true;
      run.types = [Math.random() < 0.5 ? 0 : 2, 1, run.next(1)];
      run.gates[1] += Math.random() * 320;
      run.gates[2] = run.gates[1] + 1350 + Math.random() * 450;
      ctx.props.actor?.play("run", { loop: true });
      console.log("Running");
    } else if (!run.height) {
      run.velocity = 1490;
      ctx.props.actor?.play("jump", { speed: 1.38, loop: false });
      ctx.audio.play(ctx.props.jumpSound);
      console.log("Jump");
    }
  },
  onUpdate(ctx, dt) {
    const run = ctx.state.run as Run;
    if (run.started && !run.lost) {
      dt = Math.min(dt, 0.05);
      run.elapsed += dt;
      const speed = Math.min(1580, 840 + run.elapsed * 35);
      const delta = dt * speed;
      run.distance += delta;
      if (run.height || run.velocity) {
        run.height += dt * (run.velocity - 1500 * dt);
        run.velocity -= 3000 * dt;
        if (run.height <= 0) {
          run.height = run.velocity = 0;
          ctx.props.actor?.play("run", { loop: true });
        }
      }
      run.roads.forEach((x, i) => {
        run.roads[i] = x - delta;
        if (run.roads[i] <= -480) {
          run.roads[i] += 2400;
          run.tiles[i] = Math.floor(Math.random() * 3);
        }
      });
      run.gates = run.gates.map((x) => x - delta);
      run.gates.forEach((x, i) => {
        // Leave at least one full jump plus recovery even as speed increases.
        if (x < -180) {
          const last = Math.max(...run.gates);
          run.types[i] = run.next(run.types[run.gates.indexOf(last)]);
          run.gates[i] =
            last +
            Math.max(
              1350,
              Math.min(1580, speed + 180) * (1.24 + Math.random() * 0.48),
            );
        }
        const obstacle = patterns[run.types[i]];
        if (
          Math.abs(x - 370) < obstacle.half + 40 &&
          run.height < obstacle.top
        ) {
          run.lost = true;
          ctx.props.actor?.play("death", { loop: false, speed: 0.22 });
          console.log("Signal lost");
        }
      });
    }
    // The Spine jump clip already lifts the rig above its origin.
    ctx.self.y = -run.height * 0.36;
    run.roads.forEach((x, i) => {
      ctx.scene.display("Road" + i, x - i * 480, 0);
      for (let k = 0; k < 3; k++)
        ctx.scene.display(
          "Tiles" + i + "x" + k,
          0,
          -300 * k,
          k === run.tiles[i] ? 1 : 0,
        );
    });
    run.gates.forEach((x, i) => {
      const id = "Gate" + i;
      ctx.scene.display(id, x - 1400 - i * 1500, 0);
      patterns.forEach((pattern, k) =>
        ctx.scene.display(
          id + pattern.name,
          -pattern.shelfX,
          k ? -1140 : 0,
          run.types[i] === k ? 1 : 0,
        ),
      );
    });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 8; i++) {
        const origin = j * 960 + i * 120;
        ctx.scene.display(
          "Tower" + j + "x" + i,
          ((origin + 2880 - ((run.distance * 0.22) % 2880) + 120) % 2880) -
            120 -
            origin,
          0,
        );
      }
    ctx.scene.display("Saturn", -250 * Math.sin(run.distance / 8400), 0);
    const metres = Math.floor(run.distance / 100) % 100000;
    if (metres !== run.lastMetres) {
      run.lastMetres = metres;
      if (ctx.props.scoreText)
        ctx.props.scoreText.text = String(metres).padStart(5, "0");
    }
    const prompt = !run.started || run.lost;
    ctx.scene.display("Prompt", 0, 0, prompt ? 0.95 : 0);
    ctx.scene.display("Intro", 0, 0, run.started ? 0 : 1);
    ctx.scene.display("Lost", 0, 530, run.lost ? 1 : 0);
    ctx.scene.display("Hint", 0, 0, prompt ? 1 : 0);
  },
});
