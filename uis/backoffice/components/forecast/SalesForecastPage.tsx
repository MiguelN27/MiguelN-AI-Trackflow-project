"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import { useCallback, useEffect, useState } from "react";
import { BarTable } from "@/components/common/BarTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StateMessage } from "@/components/common/StateMessage";
import { ForecastChart } from "@/components/forecast/ForecastChart";
import { formatNumber, formatPercent } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import {
  describeForecastError,
  featureLabel,
  type ForecastErrorMetrics,
  formatEur,
  formatMonth,
  getSalesForecast,
  type SalesForecast,
} from "@/lib/forecast";

const percent = (value: number, locale: Locale) =>
  formatPercent(locale, value / 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const score = (value: number, locale: Locale) =>
  formatNumber(locale, value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const METRIC_ROWS: { key: keyof ForecastErrorMetrics; format: (v: number, locale: Locale) => string }[] = [
  { key: "rmse_eur", format: formatEur },
  { key: "rmse_pct_of_mean", format: percent },
  { key: "mae_eur", format: formatEur },
  { key: "mape_pct", format: percent },
  { key: "r2", format: score },
  { key: "gini", format: score },
];

function yearRange(years: number[]) {
  return years.length ? `${years[0]}–${years[years.length - 1]}` : undefined;
}

/**
 * The monthly revenue forecast: how the XGBoost model did on the two test years it never
 * saw, against the seasonal naive baseline, with its 80% band, its strongest features and
 * the formal fit diagnosis. Read-only: the figures are the saved results of the trained
 * model (docs/SALES_FORECAST.md).
 */
export function SalesForecastPage() {
  const { locale, t: i18n } = useI18n();
  const copy = i18n.forecast;
  const [forecast, setForecast] = useState<SalesForecast | null>(null);
  const [failure, setFailure] = useState<{ cause: unknown } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [showTable, setShowTable] = useState(false);

  const retry = useCallback(() => {
    setFailure(null);
    setAttempt((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    getSalesForecast()
      .then((data) => {
        if (active) setForecast(data);
      })
      .catch((failure: unknown) => {
        if (active) setFailure({ cause: failure });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const totalGain = forecast ? forecast.top_features.reduce((sum, item) => sum + item.gain, 0) : 0;
  const error = failure ? describeForecastError(failure.cause, locale) : null;
  const diagnosis = forecast?.diagnosis;
  const diagnoses: Record<string, string[]> = copy.diagnosis;
  const diagnosisText = diagnosis && Object.hasOwn(diagnoses, diagnosis.label) ? diagnoses[diagnosis.label] : null;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:px-10">
      <PageHeader section={i18n.modules.commercialTeam} title={i18n.modules.salesForecast}>
        {copy.intro(forecast ? yearRange(forecast.train_years) : undefined, forecast ? yearRange(forecast.test_years) : undefined)}
      </PageHeader>

      {error ? (
        <StateMessage tone="error">
          <p>{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-red-300 bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
          >
            {i18n.modules.retryAgain}
          </button>
        </StateMessage>
      ) : null}
      {!forecast && !error ? <StateMessage tone="info">{i18n.modules.loadingForecast}</StateMessage> : null}

      {forecast ? (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-[color:var(--foreground)]">{i18n.modules.forecastVsActual}</h2>
              <button
                type="button"
                onClick={() => setShowTable((current) => !current)}
                aria-expanded={showTable}
                aria-controls="forecast-table"
                className="text-sm font-semibold text-[color:var(--brand-primary)] hover:underline"
              >
                {showTable ? i18n.modules.hideTable : i18n.modules.showTable}
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {forecast.band_coverage_pct !== null
                ? `${copy.coverage(percent(forecast.band_coverage_pct, locale))} `
                : null}
              {copy.mean(formatEur(forecast.mean_monthly_revenue_eur, locale))}
            </p>
            <div className="mt-4">
              <ForecastChart months={forecast.months} />
            </div>
            {showTable ? (
              <div id="forecast-table" className="mt-4 overflow-x-auto">
                <table className="min-w-full text-left text-sm tabular-nums">
                  <caption className="sr-only">{copy.caption}</caption>
                  <thead className="border-b border-[color:var(--border-soft)] text-xs uppercase tracking-[0.12em] text-slate-500">
                    <tr>
                      {copy.columns.map((label) => (
                        <th key={label} scope="col" className="py-2 pr-4 font-semibold">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {forecast.months.map((month) => (
                      <tr key={month.month} className="border-b border-[color:var(--border-soft)]/60">
                        <th scope="row" className="py-1.5 pr-4 font-medium">
                          {formatMonth(month.month, locale)}
                        </th>
                        <td className="py-1.5 pr-4">{formatEur(month.forecast_eur, locale)}</td>
                        <td className="py-1.5 pr-4">{formatEur(month.lower_eur, locale)}</td>
                        <td className="py-1.5 pr-4">{formatEur(month.upper_eur, locale)}</td>
                        <td className="py-1.5 pr-4">{month.actual_eur === null ? "—" : formatEur(month.actual_eur, locale)}</td>
                        <td className="py-1.5 pr-4">{month.baseline_eur === null ? "—" : formatEur(month.baseline_eur, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5">
              <h2 className="text-lg font-semibold text-[color:var(--foreground)]">{i18n.modules.acc}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {copy.comparison}
              </p>
              <table className="mt-4 w-full text-left text-sm tabular-nums">
                <thead className="border-b border-[color:var(--border-soft)] text-xs uppercase tracking-[0.12em] text-slate-500">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-semibold">
                      {i18n.modules.measure}
                    </th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">
                      {i18n.modules.model}
                    </th>
                    <th scope="col" className="py-2 text-right font-semibold">
                      {i18n.modules.baseline}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {METRIC_ROWS.map((row) => (
                    <tr key={row.key} className="border-b border-[color:var(--border-soft)]/60 align-top">
                      <th scope="row" className="py-2 pr-3 font-medium">
                        {copy.metrics[row.key][0]}
                        <span className="block text-xs font-normal text-slate-500">{copy.metrics[row.key][1]}</span>
                      </th>
                      <td className="py-2 pr-3 text-right font-semibold text-[color:var(--foreground)]">
                        {row.format(forecast.model[row.key], locale)}
                      </td>
                      <td className="py-2 text-right text-slate-600">{row.format(forecast.baseline[row.key], locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="space-y-6 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5">
              <BarTable
                title={i18n.modules.forecastDrivers}
                rows={forecast.top_features.map((item) => ({
                  key: item.feature,
                  label: featureLabel(item.feature),
                  value: Math.round((item.gain / (totalGain || 1)) * 1000) / 10,
                }))}
                unit="%"
              />
              {diagnosis ? (
                <div className="flex items-start gap-3 rounded-xl border border-[color:var(--border-soft)] p-4 text-sm">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color:var(--status-warning)] text-xs font-bold text-[color:var(--foreground)]"
                  >
                    !
                  </span>
                  <p className="text-slate-700">
                    <span className="font-semibold text-[color:var(--foreground)]">
                      {i18n.modules.fitDiagnosis} {diagnosisText?.[0] ?? diagnosis.label.replace(/_/g, " ")}.
                    </span>{" "}
                    {diagnosisText?.[1]}
                    {diagnosis.corrective_action
                      ? ` ${copy.correction(diagnosis.corrective_action.replace(/_/g, " "), diagnosis.corrective_action_applied)}`
                      : null}
                  </p>
                </div>
              ) : null}
              <p className="text-xs text-slate-500">
                {forecast.algorithm}; {forecast.forecast_mode}.
              </p>
            </section>
          </div>
        </div>
      ) : null}
    </main>
  );
}
