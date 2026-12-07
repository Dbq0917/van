import van from "vanjs-core";
import {
  alignAttributeKey,
  normalizeChildren,
  normalizeStyleValue,
  parseEventKey,
} from "./hyper.js";

// JSX element factory for VanJS.
//
// Host elements are ALWAYS created by VanJS core's tag factory
// (`van.tags[tag]`). This module's only job before calling it is to align the
// JSX/React prop vocabulary with what core understands: event names
// (`onDoubleClick` -> `ondblclick`), a few reflected attribute names
// (`className` -> `class`) and style values (objects / states / derived
// getters -> core-bindable style values). Core then owns attribute setting,
// event binding and reactive updates, so a state change never rebuilds the
// element (which would reset focus/cursor in inputs).
const createElement = (jsxTag, props, ...extraChildren) => {
  if (typeof jsxTag === "string") {
    const inputProps = props ?? {};
    let { children, style, ref, key: _key, ...rest } = inputProps;

    // Classic JSX transform passes children as trailing arguments. The
    // automatic runtime puts them in `props.children` (and passes `key` as
    // the third argument to the `jsx` wrapper, which never reaches here).
    if (extraChildren.length > 0) {
      children = extraChildren.length === 1 ? extraChildren[0] : extraChildren;
    }

    const factoryProps = {};
    const captureListeners = [];
    for (const [rawKey, value] of Object.entries(rest)) {
      const event = parseEventKey(rawKey);
      if (event !== null) {
        if (event.capture) {
          // Core's event setter only registers bubble-phase listeners. Keep
          // React's `onXxxCapture` vocabulary working by attaching the
          // capture listener to the finished element below.
          captureListeners.push([event.eventType, value]);
        } else {
          factoryProps[`on${event.eventType}`] = value;
        }
        continue;
      }

      factoryProps[alignAttributeKey(rawKey)] = value;
    }

    if (style !== undefined) {
      factoryProps.style = normalizeStyleValue(style);
    }

    // The tag factory creates the element, applies every prop (including the
    // initial reactive values synchronously) and appends all children before
    // returning, so the element handed to `ref` below is fully assembled.
    const element = van.tags[jsxTag](
      factoryProps,
      normalizeChildren(children),
    );

    for (const [eventType, handler] of captureListeners) {
      if (typeof handler === "function") {
        element.addEventListener(eventType, handler, true);
      }
    }

    if (ref != null) {
      if (typeof ref === "function") {
        ref(element);
      } else {
        // `ref` is a VanJS state (the documented contract); assign only
        // after attributes and children are in place.
        ref.val = element;
      }
    }

    return element;
  }

  if (typeof jsxTag === "function") {
    const inputProps = props ?? {};
    let { children, style, ref, key: _key, ...rest } = inputProps;
    if (extraChildren.length > 0) {
      children = extraChildren.length === 1 ? extraChildren[0] : extraChildren;
    }
    // Function components are plain VanJS component functions: invoke them
    // with the JSX props (including `children`, raw `style` and `ref`) and
    // let their own host elements go through the same factory path.
    return jsxTag({
      ...rest,
      ...(style !== undefined ? { style } : {}),
      ...(ref !== undefined ? { ref } : {}),
      children,
    });
  }

  return undefined;
};

export { createElement };
export default createElement;
