import { defineComponent, spine, audio } from "orbit";

class Run {
  started = false;
  lost = false;
  distance = 0;
  height = 0;
  velocity = 0;
  gates = [1400, 2900, 4400];
  roads = [0, 480, 960, 1440, 1920];
  tiles = [0, 1, 2, 0, 1];
}

export default defineComponent({
  name: "Runner",
  category: "Gameplay",
  properties: { actor: spine(), jumpSound: audio() },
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
      run.gates[1] += Math.random() * 320;
      run.gates[2] = run.gates[1] + 1350 + Math.random() * 450;
      ctx.props.actor?.play("run", { loop: true });
      console.log("Running");
    } else if (!run.height) {
      run.velocity = 1490;
      ctx.props.actor?.play("jump", { speed: 1.38, loop: false });
      ctx.props.jumpSound?.play();
      console.log("Jump");
    }
  },
  onUpdate(ctx, dt) {
    const run = ctx.state.run as Run;
    if (run.started && !run.lost) {
      dt = Math.min(dt, 0.05);
      const speed = Math.min(1380, 840 + run.distance / 140);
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
        if (x < -120)
          run.gates[i] =
            Math.max(...run.gates) +
            Math.max(1410, (speed + 60) * (1.32 + Math.random() * 0.55));
        if (Math.abs(x - 370) < 102 && run.height < 132) {
          run.lost = true;
          ctx.props.actor?.play("death", { loop: false, speed: 0.22 });
          console.log("Signal lost");
        }
      });
    }
    // The Spine jump clip already lifts the rig above its origin.
    ctx.y = -run.height * 0.36;
    run.roads.forEach((x, i) => {
      ctx.display("Road" + i, x - i * 480, 0);
      for (let k = 0; k < 3; k++)
        ctx.display(
          "Tiles" + i + "x" + k,
          k ? 4000 : 0,
          0,
          k === run.tiles[i] ? 1 : 0,
        );
    });
    run.gates.forEach((x, i) =>
      ctx.display("Gate" + i, x - 1400 - i * 1500, 0),
    );
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 8; i++) {
        const origin = j * 960 + i * 120;
        ctx.display(
          "Tower" + j + "x" + i,
          ((origin + 2880 - ((run.distance * 0.22) % 2880) + 120) % 2880) -
            120 -
            origin,
          0,
        );
      }
    ctx.display("Saturn", -250 * Math.sin(run.distance / 8400), 0);
    const digits = String(Math.floor(run.distance / 100) % 100000).padStart(
      5,
      "0",
    );
    for (let j = 0; j < 5; j++)
      for (let d = 0; d < 10; d++)
        ctx.display(
          "N" + j + "x" + d,
          0,
          d ? 200 : 0,
          Number(digits[j]) === d ? 1 : 0,
        );
    const prompt = !run.started || run.lost;
    ctx.display("Prompt", 0, 0, prompt ? 0.95 : 0);
    ctx.display("Intro", 0, 0, run.started ? 0 : 1);
    ctx.display("Lost", 0, 530, run.lost ? 1 : 0);
    ctx.display("Hint", 0, 0, prompt ? 1 : 0);
  },
});
