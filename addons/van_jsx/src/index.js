import van from "vanjs-core";

export function createState(initialValue) {
  return van.state(initialValue);
}

export { default as createElement } from "./createElement.js";
export { jsx, jsxs, jsxDEV, Fragment } from "./jsx-runtime.js";
export { styleToString, normalizeStyleValue, alignAttributeKey, parseEventKey } from "./hyper.js";
