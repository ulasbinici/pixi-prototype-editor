// Loaded as text only in the sandbox worker. No project code runs in the editor.
const instances = [];
let commands = [];
const send = self.postMessage.bind(self);
const console = {
  log: (...args) =>
    commands.push(["log", args.map(String).join(" ").slice(0, 400)]),
};
class Component {
  x = 0;
  y = 0;
  rotation = 0;
  alpha = 1;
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
const orbit = { Component, Spine, AudioClip, property: () => () => {} };
const require = (name) => {
  if (name === "orbit") return orbit;
  throw Error("Only orbit imports are supported");
};
function invoke(instance, event, arg) {
  try {
    instance.obj[event]?.(arg);
  } catch (e) {
    throw Error(
      instance.script + " · " + instance.obj.name + " · " + event + ": " + e,
    );
  }
}
self.onmessage = ({ data }) => {
  try {
    if (data.init) {
      for (const binding of data.init) {
        const obj = new modules[binding.script]();
        if (!(obj instanceof Component))
          throw Error(binding.script + " must extend Component");
        obj.name = binding.name;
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
    for (const [event, id, arg] of data.events ?? []) {
      for (const i of instances) if (!id || i.id === id) invoke(i, event, arg);
    }
    if (data.dt !== undefined)
      for (const i of instances) invoke(i, "onUpdate", data.dt);
    for (const { id, obj } of instances)
      commands.push(["pose", id, obj.x, obj.y, obj.rotation, obj.alpha]);
    send(commands);
    commands = [];
  } catch (e) {
    send(String(e));
  }
};
