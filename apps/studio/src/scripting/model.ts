export type { FieldSpec, Plugin } from "@orbit/sdk";
export type { Binding } from "@orbit/core";
export type Sources = Record<string, string>;
export function template(name: string) {
  return `import { defineComponent, number } from "orbit";

export default defineComponent({
  name: "${name}",
  category: "Motion",
  properties: { speed: number(90) },
  onUpdate(ctx, dt) {
    ctx.self.rotation += ctx.props.speed * dt;
  },
});`;
}
