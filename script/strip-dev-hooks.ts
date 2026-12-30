/**
 * Vite plugin for the itch.io build: removes the `window.__PIXLAB_…__ = …` test hooks. Rollup then
 * drops whatever only they used. Only whole statements go, and script/build-itch.ts stops if any
 * hook is left.
 */
import type { Plugin } from "vite";

const isHook = (node: any): boolean =>
  node?.type === "MemberExpression" &&
  node.object.type === "Identifier" &&
  node.object.name === "window" &&
  node.property.type === "Identifier" &&
  node.property.name.startsWith("__PIXLAB_");

export function stripDevHooks(): Plugin {
  return {
    name: "strip-dev-hooks",
    enforce: "post",
    transform(code, id) {
      if (!code.includes("__PIXLAB_") || id.includes("node_modules")) return null;
      const cuts: [number, number][] = [];
      const visit = (node: any) => {
        if (!node || typeof node !== "object") return;
        if (Array.isArray(node)) return node.forEach(visit);
        if (node.type === "ExpressionStatement") {
          const e = node.expression;
          if ((e.type === "AssignmentExpression" && isHook(e.left)) || (e.type === "UnaryExpression" && e.operator === "delete" && isHook(e.argument))) {
            cuts.push([node.start, node.end]);
            return;
          }
        }
        for (const key in node) if (key !== "loc" && key !== "range") visit(node[key]);
      };
      visit(this.parse(code));
      // Blanks of the same length, so that nothing else moves
      let out = code;
      for (const [start, end] of cuts) out = `${out.slice(0, start)};${out.slice(start + 1, end).replace(/[^\n]/g, " ")}${out.slice(end)}`;
      return { code: out, map: null };
    },
  };
}
