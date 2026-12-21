import { authoring } from "./authoring.js";
import { ComponentRegistry } from "./registry";

// Interpret only literal metadata. Never import or evaluate a project's module.
export function inspectSDK(ts, source) {
  const node = source.statements.find(ts.isExportAssignment)?.expression;
  if (!node) return;
  const fail = (message) => {
    throw Error("SDK: " + message);
  };
  function entries(n) {
    if (!n || !ts.isObjectLiteralExpression(n))
      fail("Expected an inline object");
    const names = new Set();
    return n.properties.map((p) => {
      if (!p.name || (!ts.isIdentifier(p.name) && !ts.isStringLiteral(p.name)))
        fail("Use literal keys");
      const key = p.name.text;
      if (
        !key ||
        ["__proto__", "constructor", "prototype"].includes(key) ||
        names.has(key)
      )
        fail("Invalid or duplicate key: " + key);
      names.add(key);
      return [key, p.initializer];
    });
  }
  function literal(n) {
    if (ts.isStringLiteralLike(n)) return n.text;
    if (ts.isNumericLiteral(n)) return Number(n.text);
    if (
      ts.isPrefixUnaryExpression(n) &&
      n.operator === ts.SyntaxKind.MinusToken &&
      ts.isNumericLiteral(n.operand)
    )
      return -Number(n.operand.text);
    if (
      n.kind === ts.SyntaxKind.TrueKeyword ||
      n.kind === ts.SyntaxKind.FalseKeyword
    )
      return n.kind === ts.SyntaxKind.TrueKeyword;
    if (ts.isObjectLiteralExpression(n))
      return Object.fromEntries(entries(n).map(([k, v]) => [k, literal(v)]));
    fail("Use literal defaults and bounds");
  }
  function read(n, depth = 0) {
    if (depth > 12 || !ts.isCallExpression(n))
      fail("Expected an inline property builder");
    const k = n.expression.getText();
    if (!Object.hasOwn(authoring, k) || k.startsWith("define"))
      fail("Unknown property " + k);
    const args = n.arguments;
    if (["group", "array"].includes(k) && args.length !== 1)
      fail("Provide a single field definition to " + k);
    if (k === "group") return authoring.group(fields(args[0], depth + 1));
    if (k === "array") return authoring.array(read(args[0], depth + 1));
    const field = authoring[k](...args.map(literal));
    if (
      k === "number" &&
      ([field.min, field.max, field.step, field.value].some(
        (x) => x !== undefined && !Number.isFinite(x),
      ) ||
        field.min > field.value ||
        field.max < field.value ||
        field.step <= 0)
    )
      fail("Invalid number range");
    if (
      ((k === "string" || k === "event") && typeof field.value !== "string") ||
      (k === "boolean" && typeof field.value !== "boolean")
    )
      fail("Invalid default");
    return field;
  }
  function fields(n, d) {
    return Object.fromEntries(entries(n).map(([key, v]) => [key, read(v, d)]));
  }
  function spec([name, f]) {
    return {
      ...f,
      name,
      fields: f.fields && Object.entries(f.fields).map(spec),
      element: f.element && spec(["Item", f.element]),
    };
  }
  function definition(n, helper) {
    if (!ts.isCallExpression(n) || n.expression.getText() !== helper)
      fail("Expected " + helper + "(...)");
    return Object.fromEntries(entries(n.arguments[0]));
  }
  function component(n) {
    const c = definition(n, "defineComponent");
    const name = literal(c.name),
      category = c.category ? literal(c.category) : "General";
    if (typeof name !== "string" || typeof category !== "string")
      fail("Invalid name or category");
    return {
      name,
      category,
      fields: Object.entries(fields(c.properties, 0)).map(spec),
      actions: c.actions ? entries(c.actions).map(([k]) => k) : [],
    };
  }
  let plugin;
  if (
    ts.isCallExpression(node) &&
    node.expression.getText() === "definePlugin"
  ) {
    const p = definition(node, "definePlugin");
    if (
      !ts.isArrayLiteralExpression(p.components) ||
      !p.components.elements.length
    )
      fail("Add at least one component");
    plugin = {
      name: literal(p.name),
      components: p.components.elements.map(component),
    };
    if (typeof plugin.name !== "string" || !plugin.name.trim())
      fail("Invalid plugin name");
  } else plugin = { name: "", components: [component(node)] };
  new ComponentRegistry().register(source.fileName, plugin);
  return plugin;
}
