import type { State } from "vanjs-core";
import type { VanCSSProperties } from "./type";

export type StyleObject = VanCSSProperties;
export type StyleProp =
  | StyleObject
  | string
  | State<StyleObject | string>
  | (() => StyleObject | string);

export declare const styleToString: (
  style: StyleObject | string | null | undefined,
) => string;
export declare const normalizeStyleValue: (style: StyleProp | undefined) => unknown;
export declare const normalizeChildren: (children: unknown) => unknown;
export interface ParsedEventKey {
  eventType: string;
  capture: boolean;
}
export declare const parseEventKey: (key: string) => ParsedEventKey | null;
export declare const alignAttributeKey: (key: string) => string;
