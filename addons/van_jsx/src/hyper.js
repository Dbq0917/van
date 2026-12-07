// Alignment layer for the JSX runtime.
//
// The JSX/React prop vocabulary differs from the DOM/VanJS vocabulary in three
// places: property names (className -> class), event names (onDoubleClick ->
// ondblclick) and style values (style objects -> CSS text). This module only
// normalizes those values *before* they enter VanJS core's tag factory. All
// actual DOM creation, reactive binding and updates stay inside `van.tags`.

// CSS properties that accept a unitless number. Everything else numeric gets
// the `px` unit, matching the common JSX/React style expectation.
const UNITLESS_PROPERTIES = new Set([
  "animationIterationCount", "aspectRatio", "borderImageOutset",
  "borderImageSlice", "borderImageWidth", "boxFlex", "boxFlexGroup",
  "boxOrdinalGroup", "columnCount", "columns", "flex", "flexGrow",
  "flexPositive", "flexShrink", "flexNegative", "flexOrder", "gridArea",
  "gridRow", "gridRowEnd", "gridRowSpan", "gridRowStart", "gridColumn",
  "gridColumnEnd", "gridColumnSpan", "gridColumnStart", "fontWeight",
  "lineClamp", "lineHeight", "opacity", "order", "orphans", "scale",
  "tabSize", "widows", "zIndex", "zoom", "fillOpacity", "floodOpacity",
  "strokeDasharray", "strokeDashoffset", "strokeMiterlimit",
  "strokeOpacity", "strokeWidth",
]);

// React event suffixes whose DOM event type is not the naive lowercased name.
const EVENT_TYPE_ALIASES = {
  DoubleClick: "dblclick",
};

// React/JSX attribute names that core's tag factory would otherwise hand to
// setAttribute under the wrong name (or handle inconsistently across
// HTML/SVG). Keys not listed here are either real DOM IDL properties that
// core picks up via the property descriptor or attributes the DOM lowercases.
const ATTRIBUTE_KEY_ALIASES = {
  className: "class",
  htmlFor: "for",
  tabIndex: "tabindex",
};

const camelToKebab = (name) =>
  name.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());

// Serialize a JSX style object into a CSS declaration string.
// Custom properties (`--x`) are preserved verbatim (their names are
// case-sensitive and must never be camel-cased or truncated).
export const styleToString = (style) => {
  if (style == null) return "";
  if (typeof style === "string") return style;
  if (typeof style !== "object") return String(style);

  let cssText = "";
  for (const [rawName, rawValue] of Object.entries(style)) {
    if (rawValue == null || rawValue === false) continue;
    const name = rawName.startsWith("--") ? rawName : camelToKebab(rawName);
    let value;
    if (typeof rawValue === "number") {
      value = UNITLESS_PROPERTIES.has(rawName) ? String(rawValue) : `${rawValue}px`;
    } else {
      value = String(rawValue);
    }
    cssText += `${name}:${value};`;
  }
  return cssText;
};

const isStateLike = (value) =>
  value !== null && typeof value === "object" && "val" in value;

// Convert the `style` prop into a value core's tag factory can bind.
// - static object  -> CSS string
// - CSS string      -> passed through (core binds it as the style attribute)
// - State<object>  -> getter that re-serializes whenever the state changes
// - () => object    -> getter that re-serializes the derived style each run
// The getter form is picked up by core's function-prop derivation, so on
// change only the `style` attribute is rewritten and the element is reused.
export const normalizeStyleValue = (style) => {
  if (style === undefined || style === null) return undefined;
  if (typeof style === "string") return style;
  if (typeof style === "function") return () => styleToString(style());
  if (isStateLike(style)) return () => styleToString(style.val);
  if (typeof style === "object") return styleToString(style);
  return style;
};

// JSX treats booleans as empty children (e.g. `{cond && <El/>}` yields
// `false`). Core's `add` already skips null/undefined but would stringify
// booleans, so drop them before handing the children to the factory. Arrays
// are flattened recursively because the automatic runtime groups siblings.
export const normalizeChildren = (children) => {
  if (Array.isArray(children)) {
    const normalized = [];
    for (const child of children.flat(Infinity)) {
      if (typeof child === "boolean") continue;
      normalized.push(child);
    }
    return normalized;
  }
  if (typeof children === "boolean") return undefined;
  return children;
};

// Parse an event prop key into the concrete DOM event type.
// Returns null when the key is not an event handler prop.
export const parseEventKey = (key) => {
  const captureMatch = /^on(.+)Capture$/.exec(key);
  if (captureMatch) {
    return { eventType: toDomEventType(captureMatch[1]), capture: true };
  }
  if (key.startsWith("on") && key.length > 2) {
    return { eventType: toDomEventType(key.slice(2)), capture: false };
  }
  return null;
};

const toDomEventType = (suffix) => {
  if (EVENT_TYPE_ALIASES[suffix] !== undefined) {
    return EVENT_TYPE_ALIASES[suffix];
  }
  const lowercased = suffix.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
  return lowercased === "doubleclick" ? "dblclick" : lowercased;
};

// Align a non-event prop key with the name core's tag factory expects.
export const alignAttributeKey = (key) => ATTRIBUTE_KEY_ALIASES[key] ?? key;
