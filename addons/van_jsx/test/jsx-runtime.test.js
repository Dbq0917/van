import test from "node:test";
import assert from "node:assert/strict";

import "./dom-env.js";
import { window, document, tick, mount } from "./dom-env.js";
import van from "vanjs-core";
import { createElement } from "../src/createElement.js";
import { jsx, jsxs, jsxDEV, Fragment } from "../src/jsx-runtime.js";
import { styleToString } from "../src/hyper.js";

const MouseEventCtor = window.MouseEvent;
const EventCtor = window.Event;

const click = (element, type = "click") =>
  element.dispatchEvent(new MouseEventCtor(type, { bubbles: true, cancelable: true }));

test("host elements go through van.tags with aligned attribute names", () => {
  const el = jsx("div", {
    className: "box",
    id: "main",
    "data-role": "panel",
    children: "hello",
  });

  assert.equal(el.tagName, "DIV");
  assert.equal(el.getAttribute("class"), "box");
  assert.equal(el.className, "box");
  assert.equal(el.id, "main");
  assert.equal(el.getAttribute("data-role"), "panel");
  assert.equal(el.textContent, "hello");
  assert.ok(el instanceof window.HTMLElement);

  const label = jsx("label", { htmlFor: "input-id", children: "name" });
  assert.equal(label.getAttribute("for"), "input-id");

  const input = jsx("input", { tabIndex: 3 });
  assert.equal(input.getAttribute("tabindex"), "3");

  const viaClass = jsx("span", { class: "raw-class", children: "x" });
  assert.equal(viaClass.getAttribute("class"), "raw-class");
});

test("static style objects are serialized and applied", () => {
  const el = jsx("div", {
    style: { color: "red", backgroundColor: "#ffffff", fontSize: 12, opacity: 0.5 },
  });

  assert.equal(el.style.color, "red");
  assert.equal(el.style.backgroundColor, "#ffffff");
  assert.equal(el.style.fontSize, "12px");
  assert.equal(el.style.opacity, "0.5");

  const css = el.getAttribute("style") ?? el.style.cssText;
  assert.match(css, /color:\s*red/);
  assert.match(css, /background-color:\s*#ffffff/);
  assert.match(css, /font-size:\s*12px/);
});

test("style serializer keeps custom property names intact", () => {
  assert.equal(
    styleToString({ "--brand-color": "tomato", "--MyCase": "keep", color: "blue" }),
    "--brand-color:tomato;--MyCase:keep;color:blue;",
  );

  const el = jsx("div", {
    style: { "--brand-color": "tomato", "--MyCase": "keep", color: "blue" },
  });
  assert.equal(el.style.getPropertyValue("--brand-color").trim(), "tomato");
  assert.equal(el.style.getPropertyValue("--MyCase").trim(), "keep");
  assert.equal(el.style.color, "blue");
});

test("reactive style as a State rewrites only the style slot without rebuilding", async () => {
  const styleState = van.state({ color: "red", width: 10 });
  const ref = van.state(null);
  const child = jsx("span", { children: "kid" });
  const el = jsx("div", { ref, style: styleState, children: child });
  const root = mount(el);

  assert.equal(ref.val, el);
  assert.equal(el.style.color, "red");
  assert.equal(el.style.width, "10px");
  assert.equal(el.firstElementChild, child);

  styleState.val = { color: "blue", width: 20 };
  await tick();

  assert.equal(el.style.color, "blue");
  assert.equal(el.style.width, "20px");
  assert.equal(ref.val, el, "the same element must remain the ref target");
  assert.equal(el.firstElementChild, child, "children are not rebuilt");
  assert.equal(el.parentElement, root);
});

test("reactive style as a derived function updates in place", async () => {
  const colorState = van.state("green");
  const accentState = van.state("red");
  const el = jsx("div", {
    style: () => ({ color: colorState.val, "--accent": accentState.val }),
  });
  mount(el);

  assert.equal(el.style.color, "green");
  assert.equal(el.style.getPropertyValue("--accent").trim(), "red");

  colorState.val = "purple";
  accentState.val = "#00ff00";
  await tick();

  assert.equal(el.style.color, "purple");
  assert.equal(el.style.getPropertyValue("--accent").trim(), "#00ff00");

  colorState.val = "orange";
  await tick();
  assert.equal(el.style.color, "orange");
});

test("style State holding a CSS string is bound directly", async () => {
  const styleState = van.state("color: red;");
  const el = jsx("div", { style: styleState });
  mount(el);
  assert.equal(el.style.color, "red");
  styleState.val = "color: blue;";
  await tick();
  assert.equal(el.style.color, "blue");
});

test("onClick and onDoubleClick map to the real DOM event names", () => {
  let clicks = 0;
  let doubleClicks = 0;
  const button = jsx("button", {
    onClick: () => clicks += 1,
    onDoubleClick: () => doubleClicks += 1,
    children: "go",
  });
  mount(button);

  click(button, "click");
  click(button, "dblclick");
  click(button, "dblclick");

  assert.equal(clicks, 1);
  assert.equal(doubleClicks, 2);
});

test("onClickCapture registers a capture-phase listener on the ancestor", () => {
  const order = [];
  const button = jsx("button", {
    onClick: () => order.push("bubble"),
    children: "ok",
  });
  const parent = jsx("div", {
    onClickCapture: () => order.push("capture"),
    children: button,
  });
  mount(parent);

  click(button, "click");
  assert.deepEqual(order, ["capture", "bubble"]);
});

test("state-driven click updates a reactive child and keeps the button alive", async () => {
  const count = van.state(0);
  const button = jsx("button", {
    onClick: () => { count.val += 1; },
    children: () => `count=${count.val}`,
  });
  mount(button);

  assert.equal(button.textContent, "count=0");
  click(button, "click");
  await tick();
  assert.equal(count.val, 1);
  assert.equal(button.textContent, "count=1");

  click(button, "click");
  await tick();
  assert.equal(button.textContent, "count=2");

  assert.equal(document.body.contains(button), true);
});

test("a State child used with a state-driven handler updates in place", async () => {
  const count = van.state(0);
  const button = jsx("button", {
    onClick: () => { count.val += 1; },
    children: count,
  });
  mount(button);

  assert.equal(button.textContent, "0");
  click(button, "click");
  await tick();
  assert.equal(button.textContent, "1");
});

test("ref State receives the element only after attributes and children are set", () => {
  const ref = van.state(null);
  const inner = jsx("span", { className: "inner", children: "kid" });
  const el = jsx("div", {
    ref,
    className: "box",
    style: { color: "red" },
    children: [inner, "tail"],
  });

  assert.equal(ref.val, el);
  assert.equal(ref.val.className, "box");
  assert.equal(ref.val.getAttribute("class"), "box");
  assert.equal(ref.val.style.color, "red");
  assert.equal(ref.val.children.length, 1, "only the span is an element child");
  assert.equal(ref.val.children[0], inner);
  assert.equal(ref.val.textContent, "kidtail");
  assert.equal(ref.val.isConnected, false, "ref is set before the tree is mounted");
});

test("callback refs are invoked with the fully assembled element", () => {
  let received = null;
  const el = jsx("div", {
    ref: (node) => { received = node; },
    className: "callback-ref",
    children: jsx("p", { children: "child" }),
  });
  assert.equal(received, el);
  assert.equal(received.getAttribute("class"), "callback-ref");
  assert.equal(received.querySelector("p").textContent, "child");
});

test("controlled input keeps the same node and cursor position across sync updates", async () => {
  const text = van.state("hello");
  const input = jsx("input", {
    value: text,
    onInput: (event) => { text.val = event.target.value; },
  });
  mount(input);

  input.focus();
  input.setSelectionRange(3, 3);

  input.value = "hellox";
  input.setSelectionRange(6, 6);
  input.dispatchEvent(new EventCtor("input", { bubbles: true }));
  await tick();

  assert.equal(text.val, "hellox");
  assert.equal(input.value, "hellox");
  assert.equal(input.selectionStart, 6, "cursor must not jump to the start");
  assert.equal(input.selectionEnd, 6);

  text.val = "helloxy";
  await tick();
  assert.equal(input.value, "helloxy");
  assert.ok(document.body.contains(input));
});

test("updating one bound state does not rebuild the host or static children", async () => {
  const label = van.state("old");
  const staticChild = jsx("span", { className: "static", children: "stable" });
  const el = jsx("div", { className: "host", children: [staticChild, () => label.val] });
  mount(el);

  label.val = "new";
  await tick();

  assert.equal(el.textContent, "stablenew");
  assert.equal(el.querySelector(".static"), staticChild);
  assert.equal(staticChild.isConnected, true);
});

test("automatic runtime exports honor the jsx/jsxs/jsxDEV/Fragment signatures", () => {
  assert.equal(typeof jsx, "function");
  assert.equal(typeof jsxs, "function");
  assert.equal(typeof jsxDEV, "function");
  assert.equal(typeof Fragment, "function");

  const single = jsx("span", { children: "only" }, "key-1");
  assert.equal(single.textContent, "only");

  const list = jsxs("div", { children: ["a", "b"] }, "key-2");
  assert.equal(list.tagName, "DIV");
  assert.equal(list.textContent, "ab");

  const dev = jsxDEV(
    "button",
    { onClick: () => {}, children: "dev" },
    "key-3",
    true,
    { fileName: "test.tsx", lineNumber: 1 },
    undefined,
  );
  assert.equal(dev.tagName, "BUTTON");
  assert.equal(dev.textContent, "dev");

  const fragmentTree = jsx("div", {
    children: jsx(Fragment, {
      children: [jsx("span", { children: "a" }), jsx("span", { children: "b" })],
    }),
  });
  assert.equal(fragmentTree.querySelectorAll("span").length, 2);
  assert.equal(fragmentTree.textContent, "ab");
});

test("classic createElement accepts trailing children and drops boolean children", () => {
  const el = createElement("div", { className: "classic" }, "a", 0, false, null, "b");
  assert.equal(el.getAttribute("class"), "classic");
  assert.equal(el.textContent, "a0b");
  assert.ok(!el.textContent.includes("false"));
  assert.ok(!el.textContent.includes("null"));
});

test("function components receive props and host elements use the same factory", () => {
  const Card = (props) =>
    jsx("section", {
      className: "card",
      children: [jsx("h2", { children: props.title }), props.children],
    });

  const el = jsx(Card, { title: "Title", children: jsx("p", { children: "Body" }) });
  assert.equal(el.tagName, "SECTION");
  assert.equal(el.className, "card");
  assert.equal(el.querySelector("h2").textContent, "Title");
  assert.equal(el.querySelector("p").textContent, "Body");
});

test("function components can forward a ref State to a host element", () => {
  const inputRef = van.state(null);
  const ForwardInput = (props) => jsx("input", { ref: props.ref, className: "forwarded" });
  const el = jsx(ForwardInput, { ref: inputRef });
  assert.equal(inputRef.val, el);
  assert.equal(inputRef.val.className, "forwarded");
});

test("the package self-reference exposes the runtime entry points", async () => {
  const runtime = await import("vanjs-jsx/jsx-runtime");
  assert.equal(typeof runtime.jsx, "function");
  assert.equal(typeof runtime.jsxs, "function");
  assert.equal(typeof runtime.jsxDEV, "function");
  assert.equal(typeof runtime.Fragment, "function");

  const root = await import("vanjs-jsx");
  assert.equal(typeof root.createElement, "function");
  assert.equal(typeof root.createState, "function");
  assert.equal(typeof root.jsx, "function");
});
