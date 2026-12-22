// Loaded as text only in the sandbox worker. No project code runs in the editor.
const instances = [];
let commands = [];
const send = self.postMessage.bind(self);
const console = {
  log: (...args) =>
    commands.push(["log", args.map(String).join(" ").slice(0, 400)]),
};
const roots = [];
const sceneItems = new Map();
const targets = new Map();
const namedTargets = new Map();
const nativeById = new Map();

const held = new Set();
const cues = new Set();
let elapsed = 0,
  delta = 0,
  frame = 0;
const clock = Object.freeze({
  get elapsed() {
    return elapsed;
  },
  get delta() {
    return delta;
  },
  get frame() {
    return frame;
  },
});
function playCue(cue) {
  const id = typeof cue === "string" ? cue : cue?.id;
  if (!cues.has(id)) return false;
  commands.push(["sound", id]);
  return true;
}
function sendSignal(target, signal) {
  const id = typeof target === "string" ? target : target?.id;
  if (!id || !targets.has(id) || !signal) return false;
  emit(signal, id);
  return true;
}
let bodies = new Map();
class Component {
  isKeyDown(key) {
    return held.has(key.toLowerCase());
  }
  get body() {
    return bodies.get(this.id);
  }
  instances(prefabId) {
    return roots
      .filter((n) => n.prefabId === prefabId)
      .map(({ id, x, y }) => ({ id, x, y }));
  }
  setText(id, value) {
    setText(id, value);
  }
  display(id, x, y, alpha = 1, flipX = false) {
    commands.push(["display", id, x, y, alpha, flipX]);
  }
  teleport(x, y) {
    commands.push(["teleport", this.id, x, y]);
  }
  moveX(speed) {
    commands.push(["moveX", this.id, speed]);
  }
  jump(speed) {
    commands.push(["jump", this.id, speed]);
  }

  getComponent(type) {
    const c = nativeById
      .get(this.id)
      ?.find((c) => c.enabled && c.type === type);
    return c ? structuredClone(c.properties) : undefined;
  }
  setParallax(patch) {
    const c = nativeById
      .get(this.id)
      ?.find((c) => c.enabled && c.type === "orbit.parallax");
    if (!c) throw Error("Missing Parallax component");
    const { factorX, factorY, offsetX, offsetY } = {
      ...c.properties,
      ...patch,
    };
    c.properties = { factorX, factorY, offsetX, offsetY };
    commands.push(["parallax", this.id, factorX, factorY, offsetX, offsetY]);
  }
  activateCamera(id = this.id) {
    commands.push(["camera", id]);
  }
  setCameraZoom(zoom, id = this.id) {
    const c = nativeById
      .get(id)
      ?.find((c) => c.enabled && c.type === "orbit.camera");
    if (c) c.properties.zoom = zoom;
    commands.push(["cameraZoom", id, zoom]);
  }
  x = 0;
  y = 0;
  rotation = 0;
  alpha = 1;
}
// Create once per attachment. Flat calls and grouped calls share the same
// pose, body snapshots and command queue. Legacy subclasses keep their fields.
function attachContext(obj) {
  const bind = (key) => obj[key].bind(obj);
  const target = {
    id: obj.id,
    name: obj.name,
    getComponent: bind("getComponent"),
    setParallax: bind("setParallax"),
  };
  for (const key of ["x", "y", "rotation", "alpha"]) {
    Object.defineProperty(target, key, {
      enumerable: true,
      get: () => obj[key],
      set: (value) => {
        obj[key] = value;
      },
    });
  }
  obj.self = target;
  obj.scene = {
    find: (id) => targets.get(id),
    findText: textTarget,
    findAllByName: (name) => [...(namedTargets.get(name) ?? [])],
    display: bind("display"),
    setText: bind("setText"),
    instances: bind("instances"),
  };
  obj.input = { isKeyDown: bind("isKeyDown") };
  obj.physics = {
    get body() {
      return obj.body;
    },
    moveX: bind("moveX"),
    jump: bind("jump"),
    teleport: bind("teleport"),
  };
  obj.camera = {
    setActive: bind("activateCamera"),
    setZoom: bind("setCameraZoom"),
  };
  obj.events = { emit: bind("emit"), send: sendSignal };
  obj.audio = { play: playCue };
  obj.time = clock;
}
class Spine {
  constructor(id) {
    this.id = id;
  }
  play(name, opts = {}) {
    commands.push(["spine", this.id, name, opts.speed ?? 1, !!opts.loop]);
  }
}
class AudioClip {
  constructor(id) {
    this.id = id;
  }
  play() {
    commands.push(["sound", this.id]);
  }
}
const orbit = {
  ...authoring,
  Component,
  Spine,
  AudioClip,
  property: () => () => {},
};
const require = (name) => {
  if (name === "orbit") return orbit;
  throw Error("Only orbit imports are supported");
};
const signals = [];
function emit(signal, id) {
  if (signal) signals.push({ signal, id });
}
function setText(id, value) {
  const item = sceneItems.get(id);
  if (typeof item?.text === "string") item.text = value;
  commands.push(["text", id, value]);
}
function indexTarget(item) {
  const { id, name, x, y, parentId } = item;
  const target = Object.freeze({
    id,
    name,
    x,
    y,
    parentId,
    emit: (signal) => emit(signal, id),
    display: (dx, dy, alpha = 1, flipX = false) =>
      commands.push(["display", id, dx, dy, alpha, flipX]),
  });
  targets.set(id, target);
  if (!namedTargets.has(name)) namedTargets.set(name, []);
  namedTargets.get(name).push(target);
}
function textTarget(id) {
  const item = sceneItems.get(id);
  if (typeof item?.text !== "string") return undefined;
  return {
    id,
    name: item.name,
    emit: (signal) => emit(signal, id),
    get text() {
      return item.text;
    },
    set text(value) {
      setText(id, value);
    },
  };
}
function hydrate(field, value, resources) {
  const id = value?.id ?? value;
  switch (field.kind) {
    case "Group":
      return Object.fromEntries(
        field.fields.map((f) => [f.name, hydrate(f, value[f.name], resources)]),
      );
    case "Array":
      return value.map((x) => hydrate(field.element, x, resources));
    case "Spine":
      return id ? new Spine(id) : undefined;
    case "AudioClip":
      return id ? new AudioClip(id) : undefined;
    case "Event":
      return () => emit(value);
    case "Asset":
      return resources.assets.find((a) => a.id === id);
    case "SceneObject": {
      if (field.target === "text") return textTarget(id);
      const item = sceneItems.get(id);
      return item ? { ...item, emit: (signal) => emit(signal, id) } : undefined;
    }
    default:
      return value;
  }
}
function invoke(instance, event, arg) {
  try {
    if (instance.definition) {
      const fn =
        event === "action"
          ? instance.definition.actions?.[arg]
          : instance.definition[event];
      fn?.call(instance.definition, instance.obj, arg);
    } else instance.obj[event]?.(arg);
  } catch (e) {
    throw Error(
      instance.script + " · " + instance.obj.name + " · " + event + ": " + e,
    );
  }
}
self.onmessage = ({ data }) => {
  try {
    if (data.dispose) {
      for (const event of ["onDisable", "onDestroy"])
        for (const i of instances) invoke(i, event);
      send("disposed");
      return;
    }
    if (data.init) {
      for (const id of data.resources?.cues ?? []) cues.add(id);
      for (const item of data.resources?.items ?? []) {
        sceneItems.set(item.id, item);
        indexTarget(item);
        if (item.prefabId) roots.push(item);
        nativeById.set(item.id, item.nativeComponents ?? []);
      }
      for (const binding of data.init) {
        const mod = modules[binding.script];
        if (binding.component) {
          const definition = (mod.components ?? [mod]).find(
            (c) => c.name === binding.component,
          );
          if (!definition)
            throw Error("Component unavailable: " + binding.component);
          const obj = Object.assign(new Component(), {
            id: binding.id,
            name: binding.name,
            state: {},
            emit: (signal) => emit(signal),
            props: Object.fromEntries(
              binding.fields.map((f) => [
                f.name,
                hydrate(f, f.value, data.resources),
              ]),
            ),
          });
          attachContext(obj);
          instances.push({ ...binding, obj, definition });
          continue;
        }
        const obj = new mod();
        if (!(obj instanceof Component))
          throw Error(binding.script + " must extend Component");
        obj.name = binding.name;
        obj.id = binding.id;
        for (const { kind, name, value } of binding.fields) {
          if (kind === "Spine")
            obj[name] = value ? new Spine(value) : undefined;
          else if (kind === "AudioClip")
            obj[name] = value ? new AudioClip(value) : undefined;
          else if (value !== undefined) obj[name] = value;
        }
        instances.push({ ...binding, obj });
      }
      for (const event of ["onAwake", "onEnable", "onStart"])
        for (const i of instances) invoke(i, event);
    }
    if (data.dt !== undefined) {
      delta = data.dt;
      elapsed += delta;
      frame++;
    }
    if (data.bodies) bodies = data.bodies;
    for (const [event, id, arg] of data.events ?? []) {
      if (event === "clearKeys") {
        held.clear();
        continue;
      }
      if (event === "onKeyDown") held.add(arg.toLowerCase());
      if (event === "onKeyUp") held.delete(arg.toLowerCase());
      if (event === "onCollisionEnter" || event === "onCollisionExit") {
        const hit = JSON.parse(arg);
        for (const i of instances) if (i.id === id) invoke(i, event, hit);
        continue;
      }
      for (const i of instances)
        if (!id || i.id === id) {
          if (event === "action") {
            const [index, name] = JSON.parse(arg);
            if (
              i.index === index &&
              i.definition &&
              Object.hasOwn(i.definition.actions ?? {}, name)
            )
              invoke(i, event, name);
          } else invoke(i, event, arg);
        }
    }
    if (data.dt !== undefined)
      for (const i of instances) invoke(i, "onUpdate", data.dt);
    for (let count = 0; signals.length; count++) {
      if (count >= 256) throw Error("Event cycle: too many signals");
      const { id, signal } = signals.shift();
      for (const i of instances)
        if (i.definition && (!id || i.id === id)) invoke(i, "onEvent", signal);
    }
    for (const { id, obj } of instances)
      commands.push(["pose", id, obj.x, obj.y, obj.rotation, obj.alpha]);
    send(commands);
    commands = [];
  } catch (e) {
    send(String(e));
  }
};
