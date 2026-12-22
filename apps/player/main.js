import { Application } from "pixi.js";
import { loadScene, AudioPlayer } from "@orbit/runtime";
import { runScripts } from "../studio/src/scripting/play";
import { applyScriptFrame } from "../studio/src/services/renderer/EditorRenderer";

const screen = document.querySelector("main"),
  button = screen.querySelector("button"),
  info = screen.querySelector("p"),
  full = document.querySelector("#full");
const local = location.hash === "#preview" && window.opener;
async function receive() {
  if (!local) {
    const r = await fetch("./game.json");
    if (!r.ok) throw Error("Game package missing");
    return { config: await r.json() };
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(Error("Reopen the preview from Studio")),
      60000,
    );
    function ready(e) {
      if (
        e.source !== local ||
        e.origin !== location.origin ||
        e.data?.type !== "orbit-game"
      )
        return;
      clearTimeout(timer);
      window.removeEventListener("message", ready);
      window.opener = null;
      if (e.data.error) reject(Error(e.data.error));
      else resolve(e.data);
    }
    window.addEventListener("message", ready);
    local.postMessage("orbit-ready", location.origin);
  });
}
function fail(error) {
  screen.hidden = false;
  button.hidden = true;
  info.textContent = String(error);
}
async function boot() {
  const { config, files } = await receive();
  const { title, scale, resolution, build } = config;
  document.title = title;
  document.querySelector("h1").textContent = title;
  info.textContent = config.splash || "Loading scene…";
  const urls = new Map();
  function resolve(path) {
    if (!Object.hasOwn(files, path)) throw Error("Missing " + path);
    if (!urls.has(path))
      urls.set(path, new URL(URL.createObjectURL(new Blob([files[path]]))));
    return urls.get(path);
  }
  const view = files
    ? await loadScene(resolve("scene.json").href, undefined, resolve)
    : await loadScene("./project/scene.json");
  for (const url of urls.values()) URL.revokeObjectURL(url.href);
  const { width, height, background } = view.scene;
  const app = new Application();
  await app.init({ width, height, background, autoStart: false, resolution });
  const canvas = app.canvas;
  document.querySelector(".player").append(canvas);
  function resize() {
    const ratio = (scale === "cover" ? Math.max : Math.min)(
      innerWidth / width,
      innerHeight / height,
    );
    canvas.style.width = width * ratio + "px";
    canvas.style.height = height * ratio + "px";
  }
  resize();
  window.addEventListener("resize", resize);
  app.stage.addChild(view.container);
  app.render();
  const scripts = build.bindings.length > 0;
  info.textContent = scripts
    ? "This game runs project scripts. Continue only if you trust the author."
    : "Ready";
  button.textContent = scripts ? "Trust and run" : "Play";
  button.hidden = false;
  button.onclick = () => {
    screen.hidden = true;
    full.hidden = !document.fullscreenEnabled;
    full.onclick = () => {
      full.blur();
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    };
    let time = 0;
    const audio = new AudioPlayer();
    const game = scripts
      ? runScripts(
          view.audioBank,
          view.scene,
          build,
          () => time,
          console.log,
          (error) => {
            app.stop();
            audio.stop();
            game.dispose();
            fail(error);
          },
        )
      : null;
    audio.play(view.scene, view.audioBank, 0).catch(fail);
    function key(e) {
      if (e.repeat) return;
      if ([" ", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key))
        e.preventDefault();
      game?.event(e.type === "keydown" ? "onKeyDown" : "onKeyUp", "", e.key);
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", () => game?.pause());
    function hit(e) {
      const box = canvas.getBoundingClientRect();
      const x = ((e.clientX - box.left) * width) / box.width,
        y = ((e.clientY - box.top) * height) / box.height;
      return view.scene.items.findLast(
        (i) =>
          i.visible &&
          i.components?.some((c) => c.enabled) &&
          view.nodes.get(i.id)?.getBounds().containsPoint(x, y),
      )?.id;
    }
    let pressed, hover;
    canvas.onpointermove = (e) => {
      if (!game) return;
      const id = hit(e);
      if (id === hover) return;
      if (hover) game?.event("onPointerOut", hover);
      hover = id;
      if (id) game?.event("onPointerOver", id);
    };
    canvas.onpointerdown = (e) => {
      if (!game) return;
      pressed = hit(e);
      if (pressed) game?.event("onPointerDown", pressed);
      if (!pressed && e.pointerType === "touch") {
        game?.event("onKeyDown", "", " ");
        game?.event("onKeyUp", "", " ");
      }
    };
    canvas.onpointerup = (e) => {
      if (pressed) {
        game?.event("onPointerUp", pressed);
        if (hit(e) === pressed) game?.event("onClick", pressed);
      }
      pressed = undefined;
    };
    app.ticker.add((t) => {
      const dt = Math.min(0.05, t.deltaMS / 1000);
      time += dt;
      view.seek(time);
      if (game) {
        game.syncPhysics(view);
        applyScriptFrame(view, time, game.poses, game.actions, game.texts);
        view.applyCamera(true, game.camera);
        game.tick(dt);
      }
    });
    app.start();
  };
}
boot().catch(fail);
