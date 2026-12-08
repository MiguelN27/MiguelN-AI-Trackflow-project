import type { Locale } from "./config";

type EnglishRegion = "en-US" | "en-GB";
type DateValue = string | number | Date;

function intl(locale: Locale, english: EnglishRegion) {
  return locale === "es" ? "es-ES" : english;
}

export function formatNumber(
  locale: Locale,
  value: number,
  options?: Intl.NumberFormatOptions,
  english: EnglishRegion = "en-US",
) {
  return new Intl.NumberFormat(
    intl(locale, english),
    locale === "es" ? { useGrouping: "always", ...options } : options,
  ).format(value);
}

export function formatDate(
  locale: Locale,
  value: DateValue,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium" },
  english: EnglishRegion = "en-US",
) {
  return new Intl.DateTimeFormat(intl(locale, english), options).format(new Date(value));
}

export function formatDateTime(
  locale: Locale,
  value: DateValue,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" },
  english: EnglishRegion = "en-US",
) {
  return formatDate(locale, value, options, english);
}

export function formatCurrency(locale: Locale, value: number, currency: string, options?: Intl.NumberFormatOptions) {
  return formatNumber(locale, value, { ...options, style: "currency", currency });
}

/** `fraction` is a ratio, e.g. 0.5 for 50%. */
export function formatPercent(locale: Locale, fraction: number, options?: Intl.NumberFormatOptions) {
  return formatNumber(locale, fraction, { ...options, style: "percent" });
}

export function getFormat(locale: Locale) {
  return {
    number: (value: number, options?: Intl.NumberFormatOptions, english?: EnglishRegion) =>
      formatNumber(locale, value, options, english),
    date: (value: DateValue, options?: Intl.DateTimeFormatOptions, english?: EnglishRegion) =>
      formatDate(locale, value, options, english),
    dateTime: (value: DateValue, options?: Intl.DateTimeFormatOptions, english?: EnglishRegion) =>
      formatDateTime(locale, value, options, english),
    currency: (value: number, currency: string, options?: Intl.NumberFormatOptions) =>
      formatCurrency(locale, value, currency, options),
    percent: (fraction: number, options?: Intl.NumberFormatOptions) => formatPercent(locale, fraction, options),
  };
}
