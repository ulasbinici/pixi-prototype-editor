import { defineComponent, number, spine, audio } from "orbit";

type Shot = { x: number; y: number; vx: number };
class Game {
  constructor(roots: { id: string; x: number; y: number }[]) {
    this.guards = roots.map((p) => ({ ...p, dx: 0, dir: -1, alive: true }));
  }
  guards: {
    id: string;
    x: number;
    y: number;
    dx: number;
    dir: number;
    alive: boolean;
  }[];
  coins: { id: string; x: number; y: number; taken: boolean }[] = [];
  flash = { x: 0, y: 0, time: 0 };
  score = 0;
  hit = false;
  lives = 3;
  won = false;
  restart = false;
  firePressed = false;
  invulnerable = 0;
  checkpoint = 80;
  death = 0;
  facing = 1;
  cooldown = 0;
  shots: (Shot | null)[] = Array(6).fill(null);
}

export default defineComponent({
  name: "Walker",
  category: "Gameplay",
  properties: {
    actor: spine(),
    fire: audio(),
    pickup: audio(),
    launch: audio(),
    speed: number(220, { min: 0, max: 600 }),
    jumpSpeed: number(510, { min: 100, max: 800 }),
  },
  onStart(ctx) {
    const game = new Game(ctx.instances("Sentry"));
    game.coins = ctx.instances("Gold").map((p) => ({ ...p, taken: false }));
    ctx.state.game = game;
  },
  onUpdate(ctx, dt) {
    const g = ctx.state.game as Game;
    dt = Math.min(dt, 0.05);
    const right = ctx.isKeyDown("d") || ctx.isKeyDown("ArrowRight");
    const left = ctx.isKeyDown("a") || ctx.isKeyDown("ArrowLeft");
    const direction = Number(right) - Number(left);
    ctx.moveX(direction * ctx.props.speed);
    if (!ctx.body) return;
    if (g.restart) {
      ctx.teleport(80, 226);
      ctx.moveX(0);
      const next = new Game(ctx.instances("Sentry"));
      next.coins = ctx.instances("Gold").map((p) => ({ ...p, taken: false }));
      ctx.state.game = next;
      ctx.state.clip = "";
      console.log("Level restarted");
      return;
    }
    if (!g.won && g.lives && !g.death && ctx.body.x >= 2460) {
      g.won = true;
      ctx.props.actor?.play("idle", { loop: true });
      console.log("Creek cleared", g.score);
    }
    const finished = g.won || (!g.lives && !g.death);
    ctx.display("Result", 0, 286, finished ? 0.94 : 0);
    ctx.display("Won", 0, 286, g.won ? 1 : 0);
    ctx.display("Lost", 0, 286, finished && !g.won ? 1 : 0);
    ctx.display("Retry", 0, 286, finished ? 1 : 0);
    g.flash.time = Math.max(0, g.flash.time - dt);
    ctx.display("Flash", g.flash.x, g.flash.y + 100, g.flash.time / 0.3);
    for (const coin of g.coins) {
      if (
        g.lives &&
        !g.death &&
        !coin.taken &&
        Math.abs(coin.x - ctx.body.x) < 23 &&
        Math.abs(coin.y - ctx.body.y) < 36
      ) {
        coin.taken = true;
        g.flash = { x: coin.x, y: coin.y, time: 0.3 };
        ctx.props.pickup?.play();
        g.score += 100;
        console.log("Score", g.score);
      }
      ctx.display(coin.id, 0, 0, coin.taken ? 0 : 1);
    }
    for (let j = 0; j < 3; j++)
      ctx.display("Life" + j, 0, 0, j < g.lives ? 1 : 0.18);
    for (let j = 0; j <= 10; j++)
      ctx.display("Points" + j, 0, j ? 58 : 0, j * 100 === g.score ? 1 : 0);
    g.invulnerable = Math.max(0, g.invulnerable - dt);
    if (g.death || finished) {
      for (const bot of g.guards)
        ctx.display(bot.id, bot.dx, 0, bot.alive ? 1 : 0, bot.dir > 0);
      g.hit = false;
    }
    if (g.death > 0) {
      ctx.moveX(0);
      g.death = Math.max(0, g.death - dt);
      if (!g.death && g.lives > 0) {
        ctx.teleport(g.checkpoint, 226);
        g.invulnerable = 1.6;
        ctx.state.clip = "";
        console.log("Respawn", g.checkpoint);
      }
      return;
    }
    if (finished) {
      ctx.moveX(0);
      return;
    }
    if (ctx.body.x < 16 && direction < 0) ctx.moveX(0);
    if (ctx.body.grounded) {
      for (const px of [545, 1320, 2115])
        if (ctx.body.x >= px) g.checkpoint = px;
    }
    if (direction) g.facing = direction;
    ctx.display(
      ctx.id,
      0,
      0,
      g.invulnerable && Math.floor(g.invulnerable * 10) % 2 ? 0.45 : 1,
      g.facing < 0,
    );
    const { x, y } = ctx.body;
    g.cooldown -= dt;
    if (
      (g.firePressed || ctx.isKeyDown("j") || ctx.isKeyDown("f")) &&
      g.cooldown <= 0
    ) {
      const slot = g.shots.indexOf(null);
      if (slot >= 0) {
        g.shots[slot] = { x: x + g.facing * 22, y: y + 6, vx: g.facing * 560 };
        g.cooldown = 0.26;
        ctx.props.fire?.play();
        console.log("Bolt fired");
      }
    }
    g.firePressed = false;
    g.shots.forEach((shot, i) => {
      if (shot) {
        shot.x += shot.vx * dt;
        if (Math.abs(x - shot.x) > 620 || shot.x < 0 || shot.x > 2560)
          g.shots[i] = null;
      }
      const live = g.shots[i];
      ctx.display(
        "Bolt" + i,
        live?.x ?? 0,
        (live?.y ?? -60) + 60,
        live ? 1 : 0,
      );
    });
    for (const bot of g.guards) {
      if (bot.alive) {
        const distance = x - bot.x - bot.dx;
        const attack = Math.abs(distance) < 110 && Math.abs(y - bot.y) < 48;
        if (attack) bot.dir = Math.sign(distance) || bot.dir;
        bot.dx += dt * bot.dir * (attack ? 122 : 43);
        if (Math.abs(bot.dx) >= 54) {
          bot.dx = Math.sign(bot.dx) * 54;
          bot.dir = -Math.sign(bot.dx);
        }
        const shot = g.shots.findIndex(
          (b) =>
            b &&
            Math.abs(b.x - bot.x - bot.dx) < 26 &&
            Math.abs(b.y - bot.y) < 18,
        );
        if (shot >= 0) {
          bot.alive = false;
          g.flash = { x: bot.x + bot.dx, y: bot.y, time: 0.3 };
          g.shots[shot] = null;
          console.log("Sentry down", bot.id);
        } else if (Math.abs(distance) < 28 && Math.abs(y - bot.y) < 42)
          g.hit = true;
      }
      ctx.display(bot.id, bot.dx, 0, bot.alive ? 1 : 0, bot.dir > 0);
    }
    const fell = y > 272;
    if (fell || (g.hit && !g.invulnerable)) {
      g.lives--;
      if (!g.lives) console.log("Game over");
      g.death = 0.85;
      g.shots.fill(null);
      ctx.moveX(0);
      ctx.props.actor?.play("death", { loop: false });
      console.log("Lives", g.lives);
    }
    g.hit = false;
    if (g.death) return;
    const clip =
      g.cooldown > 0.1
        ? "shoot"
        : !ctx.body.grounded
          ? "jump"
          : direction
            ? "run"
            : "idle";
    if (ctx.state.clip !== clip) {
      ctx.props.actor?.play(clip, { loop: clip === "run" || clip === "idle" });
      ctx.state.clip = clip;
      console.log("Hero", clip);
    }
  },
  onKeyDown(ctx, key) {
    const game = ctx.state.game as Game;
    if (key.toLowerCase() === "r") {
      game.restart = true;
      return;
    }
    if (!game.lives || game.death || game.won) return;
    if (["j", "f"].includes(key.toLowerCase())) game.firePressed = true;
    if ((key === " " || key === "ArrowUp") && ctx.body?.grounded) {
      ctx.jump(ctx.props.jumpSpeed);
      ctx.props.launch?.play();
    }
  },
  onCollisionEnter(ctx, hit) {
    if (hit.kind === "Hazard") (ctx.state.game as Game).hit = true;
  },
});
