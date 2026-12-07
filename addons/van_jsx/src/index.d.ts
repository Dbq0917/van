import { State, StateView } from "vanjs-core";

export declare function createState<T>(initialValue: T): State<T>;
export declare function createState<T>(initialValue: T | null): StateView<T>;
export declare function createState<T = undefined>(): State<T | undefined>;

export { default as createElement } from "./createElement";
export { jsx, jsxs, jsxDEV, Fragment } from "./jsx-runtime";
export {
  styleToString,
  normalizeStyleValue,
  alignAttributeKey,
  parseEventKey,
} from "./hyper";
export type { StyleProp, ParsedEventKey } from "./hyper";
export * from "./type";
