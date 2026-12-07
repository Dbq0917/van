import type { State } from "vanjs-core";
import type { Primitive, VanCSSProperties } from "./type";

export type VanElement = Element;
export type JSXElementType<P = any> = (props: P) => VanNode | VanElement | null | undefined;
export type PrimitiveChild = Primitive | State<Primitive>;
export type VanNode =
  | VanElement
  | PrimitiveChild
  | VanNode[]
  | (() => VanNode)
  | null
  | undefined;

export type RefValue<E extends Element = Element> =
  | State<E | null>
  | ((element: E) => void)
  | null
  | undefined;

export interface CreateElementProps {
  children?: unknown;
  style?:
    | VanCSSProperties
    | string
    | State<VanCSSProperties | string>
    | (() => VanCSSProperties | string);
  ref?: RefValue;
  key?: string | number | symbol;
  [key: string]: unknown;
}

export interface CreateElement {
  (type: string, props?: CreateElementProps | null, ...extraChildren: unknown[]): Element;
  (
    type: (props: Record<string, unknown>) => unknown,
    props?: CreateElementProps | null,
    ...extraChildren: unknown[]
  ): unknown;
}

declare const createElement: CreateElement;
export { createElement };
export default createElement;
