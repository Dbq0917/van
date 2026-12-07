import { JSXElementType, VanElement } from "./createElement";
import { InnerElement, Key, TagOption } from "./type";
import type { CreateElementProps } from "./createElement";

export declare const jsx: (
  type: string | JSXElementType<any>,
  props?: CreateElementProps | null,
  key?: Key | null,
) => VanElement | unknown;
export declare const jsxs: typeof jsx;
export declare const jsxDEV: (
  type: string | JSXElementType<any>,
  props?: CreateElementProps | null,
  key?: Key | null,
  isStaticChildren?: boolean,
  source?: unknown,
  self?: unknown,
) => VanElement | unknown;
export declare const Fragment: (props: { children?: any }) => any;
export { default as createElement } from "./createElement";

export declare namespace JSX {
    type ElementType = string | JSXElementType<any>;
    interface ElementAttributesProperty {
        props: object;
    }
    interface ElementChildrenAttribute {
        children: object;
    }
    interface Element extends VanElement {
    }
    interface IntrinsicAttributes {
        key?: Key;
    }
    type IntrinsicElements = {
        [K in keyof InnerElement]: TagOption<K>;
    };
}
