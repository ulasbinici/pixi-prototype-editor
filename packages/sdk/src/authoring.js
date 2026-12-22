// Shared by the static schema reader and the isolated project worker.
export const authoring = {
  definePlugin: (plugin) => plugin,
  defineComponent: (component) => component,
  string: (value = "") => ({ kind: "String", value }),
  boolean: (value = false) => ({ kind: "Boolean", value }),
  number: (value = 0, options = {}) => ({
    kind: "Number",
    value,
    min: options.min,
    max: options.max,
    step: options.step,
  }),
  event: (value = "") => ({ kind: "Event", value }),
  textObject: () => ({
    kind: "SceneObject",
    target: "text",
    value: { $ref: "SceneObject", id: "" },
  }),
  sceneObject: () => ({
    kind: "SceneObject",
    value: { $ref: "SceneObject", id: "" },
  }),
  asset: () => ({ kind: "Asset", value: { $ref: "Asset", id: "" } }),
  spine: () => ({ kind: "Spine", value: { $ref: "Spine", id: "" } }),
  audio: () => ({ kind: "AudioClip", value: { $ref: "AudioClip", id: "" } }),
  group: (fields) => ({
    kind: "Group",
    fields,
    value: Object.fromEntries(
      Object.entries(fields).map(([k, v]) => [k, v.value]),
    ),
  }),
  array: (element) => ({ kind: "Array", element, value: [] }),
};
