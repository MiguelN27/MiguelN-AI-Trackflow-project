import type { Locale } from "../config";
import commonEn from "./en/common";
import commonEs from "./es/common";
import navEn from "./en/nav";
import navEs from "./es/nav";
import homeEn from "./en/home";
import homeEs from "./es/home";
import authEn from "./en/auth";
import authEs from "./es/auth";
import trackyEn from "./en/tracky";
import trackyEs from "./es/tracky";
import candidatesEn from "./en/candidates";
import candidatesEs from "./es/candidates";

export const en = {
  common: commonEn,
  nav: navEn,
  home: homeEn,
  auth: authEn,
  tracky: trackyEn,
  candidates: candidatesEn,
};

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer Args) => infer Result
    ? (...args: Args) => Widen<Result>
    : T extends object
      ? { [Key in keyof T]: Widen<T[Key]> }
      : T;

export type Messages = Widen<typeof en>;
export const es: Messages = {
  common: commonEs,
  nav: navEs,
  home: homeEs,
  auth: authEs,
  tracky: trackyEs,
  candidates: candidatesEs,
};
export const messages: Record<Locale, Messages> = { en, es };
