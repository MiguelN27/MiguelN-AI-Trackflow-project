import type { Locale } from "../config";
import commonEn from "./en/common";
import commonEs from "./es/common";
import navEn from "./en/nav";
import navEs from "./es/nav";
import authEn from "./en/auth";
import authEs from "./es/auth";
import trackyEn from "./en/tracky";
import trackyEs from "./es/tracky";
import modulesEn from "./en/modules";
import modulesEs from "./es/modules";
import navigationEn from "./en/navigation";
import navigationEs from "./es/navigation";
import reportingEn from "./en/reporting";
import reportingEs from "./es/reporting";
import incidentsEn from "./en/incidents";
import incidentsEs from "./es/incidents";
import suppliersEn from "./en/suppliers";
import suppliersEs from "./es/suppliers";
import rfpEn from "./en/rfp";
import rfpEs from "./es/rfp";
import operationsEn from "./en/operations";
import operationsEs from "./es/operations";
import inventoryEn from "./en/inventory";
import inventoryEs from "./es/inventory";
import forecastEn from "./en/forecast";
import forecastEs from "./es/forecast";

export const en = {
  common: commonEn,
  nav: navEn,
  auth: authEn,
  tracky: trackyEn,
  modules: modulesEn,
  navigation: navigationEn,
  reporting: reportingEn,
  incidents: incidentsEn,
  suppliers: suppliersEn,
  rfp: rfpEn,
  operations: operationsEn,
  inventory: inventoryEn,
  forecast: forecastEn,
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
  auth: authEs,
  tracky: trackyEs,
  modules: modulesEs,
  navigation: navigationEs,
  reporting: reportingEs,
  incidents: incidentsEs,
  suppliers: suppliersEs,
  rfp: rfpEs,
  operations: operationsEs,
  inventory: inventoryEs,
  forecast: forecastEs,
};
export const messages: Record<Locale, Messages> = { en, es };
