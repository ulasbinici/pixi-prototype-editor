/// <reference path="./api.d.ts" />
export * from "./registry";
import { authoring } from "./authoring.js";
export const {
  defineComponent,
  definePlugin,
  group,
  array,
  string,
  boolean,
  number,
  event,
  audio,
  asset,
  spine,
  sceneObject,
}: Pick<typeof import("orbit"), keyof typeof authoring> = authoring;
export { inspectSDK } from "./inspect.js";
