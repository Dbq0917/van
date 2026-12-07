import createElement from "./createElement.js";

// Automatic JSX runtime (`"jsx": "react-jsx"`, `jsxImportSource: "vanjs-jsx"`).
// The compiler calls `jsx` for a single child and `jsxs` for static sibling
// lists; both map to the same VanJS element factory. `key` is accepted for
// signature compatibility but VanJS has no keyed reconciliation.
export const jsx = (type, props) => createElement(type, props);

export const jsxs = (type, props) => createElement(type, props);

// Development runtime signature: jsxDEV(type, props, key, isStaticChildren,
// source, self). Debug-only arguments are ignored.
export const jsxDEV = (type, props) => createElement(type, props);

// Fragment renders its children inline; createElement invokes this as a
// function component and core's child flattening handles the returned list.
export const Fragment = (props) => props.children;

export { default as createElement } from "./createElement.js";
export { default } from "./createElement.js";
