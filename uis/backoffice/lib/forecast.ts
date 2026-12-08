/**
 * The sales forecast page (`/forecast`): the trained model's saved results, read through
 * `GET /forecasting/sales`. Nothing is trained or predicted per request; the page shows
 * what `scripts/train_sales_forecast.py` and `scripts/evaluate_sales_forecast.py` wrote.
 */

import { ApiError, parseResponseJson, requestAuthenticatedApi } from "@/lib/api-client";
import { describeError } from "@/lib/friendly-error";
import type { Locale } from "@/lib/i18n/config";
import { formatDate, formatNumber } from "@/lib/i18n/format";
import { en, messages } from "@/lib/i18n/messages";

export const SALES_FORECAST_API = "/forecasting/sales";

export type ForecastErrorMetrics = {
  rmse_eur: number;
  rmse_pct_of_mean: number;
  mae_eur: number;
  mape_pct: number;
  r2: number;
  gini: number;
};

export type ForecastMonth = {
  month: string;
  forecast_eur: number;
  lower_eur: number;
  upper_eur: number;
  actual_eur: number | null;
  baseline_eur: number | null;
};

export type SalesForecast = {
  algorithm: string;
  params: Record<string, number | string>;
  train_years: number[];
  test_years: number[];
  forecast_mode: string;
  mean_monthly_revenue_eur: number;
  model: ForecastErrorMetrics;
  baseline: ForecastErrorMetrics;
  band_method: string;
  band_coverage_pct: number | null;
  months: ForecastMonth[];
  top_features: { feature: string; gain: number }[];
  diagnosis: { label: string; corrective_action: string | null; corrective_action_applied: boolean } | null;
};

class ForecastResponseError extends Error {}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isString = (value: unknown): value is string => typeof value === "string";
const isNullableNumber = (value: unknown) => value === null || isNumber(value);

function isMetrics(value: unknown): value is ForecastErrorMetrics {
  return (
    isRecord(value) &&
    ["rmse_eur", "rmse_pct_of_mean", "mae_eur", "mape_pct", "r2", "gini"].every((key) => isNumber(value[key]))
  );
}

export function isSalesForecast(value: unknown): value is SalesForecast {
  if (!isRecord(value)) return false;
  const diagnosis = value.diagnosis;
  return (
    isString(value.algorithm) &&
    isRecord(value.params) &&
    Array.isArray(value.train_years) &&
    value.train_years.every(isNumber) &&
    Array.isArray(value.test_years) &&
    value.test_years.every(isNumber) &&
    isString(value.forecast_mode) &&
    isNumber(value.mean_monthly_revenue_eur) &&
    isMetrics(value.model) &&
    isMetrics(value.baseline) &&
    isString(value.band_method) &&
    isNullableNumber(value.band_coverage_pct) &&
    Array.isArray(value.months) &&
    value.months.length > 0 &&
    value.months.every(
      (month) =>
        isRecord(month) &&
        isString(month.month) &&
        isNumber(month.forecast_eur) &&
        isNumber(month.lower_eur) &&
        isNumber(month.upper_eur) &&
        isNullableNumber(month.actual_eur) &&
        isNullableNumber(month.baseline_eur),
    ) &&
    Array.isArray(value.top_features) &&
    value.top_features.every((item) => isRecord(item) && isString(item.feature) && isNumber(item.gain)) &&
    (diagnosis === null ||
      (isRecord(diagnosis) &&
        isString(diagnosis.label) &&
        (diagnosis.corrective_action === null || isString(diagnosis.corrective_action)) &&
        typeof diagnosis.corrective_action_applied === "boolean"))
  );
}

export async function getSalesForecast(): Promise<SalesForecast> {
  const response = await requestAuthenticatedApi(SALES_FORECAST_API, { cache: "no-store" });
  const value = await parseResponseJson(response);
  if (!isSalesForecast(value)) {
    throw new ForecastResponseError(en.forecast.unreadable);
  }
  return value;
}

export function describeForecastError(error: unknown, locale: Locale = "en"): string {
  const copy = messages[locale].forecast;
  if (error instanceof ForecastResponseError) return copy.unreadable;
  if (error instanceof ApiError && error.status === 503) {
    return copy.unavailable;
  }
  return describeError(error, copy.server, copy, locale).message;
}

export function formatEur(value: number, locale: Locale = "en"): string {
  return formatNumber(locale, value, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }, "en-GB");
}

/** "€1.19M": the chart axis and dense tables. */
export function formatEurMillions(value: number, locale: Locale = "en"): string {
  const amount = formatNumber(locale, value / 1_000_000, { minimumFractionDigits: 2, maximumFractionDigits: 2 }, "en-GB");
  return locale === "es" ? `${amount} M€` : `€${amount}M`;
}

/** "2024-01" -> "Jan 2024". */
export function formatMonth(month: string, locale: Locale = "en"): string {
  const [year, number] = month.split("-").map(Number);
  if (!year || !number) return month;
  return formatDate(
    locale,
    Date.UTC(year, number - 1, 1),
    { month: "short", year: "numeric", timeZone: "UTC" },
    "en-GB",
  );
}

/** "lag_12_ratio" -> "Lag 12 ratio": the model's feature names, readable. */
export function featureLabel(feature: string): string {
  const words = feature.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
