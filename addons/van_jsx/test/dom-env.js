// Minimal DOM bootstrap for the JSX runtime tests. Prefers happy-dom and
// falls back to jsdom when available. The runtime itself only relies on the
// standard DOM API plus VanJS core.
import { Window as HappyWindow } from "happy-dom";

const window = new HappyWindow();

globalThis.window = window;
const document = window.document;
globalThis.document = document;
for (const name of [
  "Text", "Node", "Element", "HTMLElement", "HTMLInputElement",
  "HTMLButtonElement", "HTMLLabelElement", "DocumentFragment",
  "Event", "MouseEvent", "KeyboardEvent", "InputEvent", "FocusEvent",
]) {
  if (window[name] !== undefined) globalThis[name] = window[name];
}

export { window, document };

export const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

export const mount = (node) => {
  const root = document.createElement("div");
  document.body.append(root);
  root.append(node);
  return root;
};
