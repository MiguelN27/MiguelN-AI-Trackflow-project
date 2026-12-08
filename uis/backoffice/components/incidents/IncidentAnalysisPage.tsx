"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { BarTable } from "@/components/common/BarTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StateMessage } from "@/components/common/StateMessage";
import { formatPercent } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import {
  analyzeIncidentExport,
  describeAnalysisError,
  downloadAnalysisExport,
  type IncidentAnalysis,
  MAX_ANALYSIS_UPLOAD_MB,
  ruleLabels,
  type ShareCount,
} from "@/lib/incident-analysis";

function shareRows(items: ShareCount[], locale: Locale) {
  return items.map((item) => ({
    key: item.key,
    label: item.key,
    value: item.count,
    detail: formatPercent(locale, item.share_pct / 100, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  }));
}

function saveText(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

/**
 * The Incident Report Processor as a screen: upload a helpdesk export, read how many rows
 * are usable and why the others are not, the breakdowns of the valid rows and the
 * satisfaction index, then download the metrics CSV. The figures are the CLI's
 * (`python analyze.py`). Nothing is stored, and no customer email is ever shown.
 */
export function IncidentAnalysisPage() {
  const { locale, t: i18n, format } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<IncidentAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"analyze" | "export" | null>(null);

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
    setAnalysis(null);
    setError(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError(i18n.modules.chooseFile);
      return;
    }
    setBusy("analyze");
    setError(null);
    try {
      setAnalysis(await analyzeIncidentExport(file));
    } catch (analysisError) {
      setAnalysis(null);
      setError(describeAnalysisError(analysisError));
    } finally {
      setBusy(null);
    }
  }

  async function onExport() {
    if (!file) return;
    setBusy("export");
    setError(null);
    try {
      const { filename, content } = await downloadAnalysisExport(file);
      saveText(filename, content);
    } catch (exportError) {
      setError(describeAnalysisError(exportError));
    } finally {
      setBusy(null);
    }
  }

  const labels = analysis ? ruleLabels(analysis) : {};
  const triggered = analysis ? analysis.invalid_by_rule.filter((rule) => rule.count > 0) : [];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:px-10">
      <PageHeader section={i18n.modules.incidents} title={i18n.modules.analyzeCsv}>
        {i18n.incidents.analysisIntro} {i18n.incidents.analysisCommandBefore}{" "}
        <code className="font-mono text-xs">python analyze.py</code>{i18n.incidents.analysisCommandAfter}
      </PageHeader>

      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5 sm:flex-row sm:items-end"
      >
        <label className="flex-1 text-sm font-semibold text-[color:var(--foreground)]">
          {i18n.incidents.csvUpload(MAX_ANALYSIS_UPLOAD_MB)}
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={onFileChange}
            className="mt-2 block w-full text-sm font-normal text-slate-600 file:mr-3 file:rounded-xl file:border file:border-[color:var(--border-soft)] file:bg-[color:var(--surface)] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[color:var(--brand-primary)]"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy !== null}
            aria-busy={busy === "analyze"}
            className="inline-flex min-h-11 items-center rounded-xl bg-[color:var(--brand-primary)] px-5 py-2 text-sm font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy === "analyze" ? i18n.modules.analyzing : i18n.modules.analyze}
          </button>
          <button
            type="button"
            onClick={onExport}
            disabled={busy !== null || !analysis}
            aria-busy={busy === "export"}
            className="inline-flex min-h-11 items-center rounded-xl border border-[color:var(--border-soft)] px-5 py-2 text-sm font-semibold text-[color:var(--brand-primary)] transition hover:bg-[color:var(--brand-primary)]/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy === "export" ? i18n.modules.preparing : i18n.modules.downloadMetrics}
          </button>
        </div>
      </form>

      {error ? (
        <StateMessage tone="error" className="mt-4">
          {error}
        </StateMessage>
      ) : null}

      {analysis ? (
        <div className="mt-6 space-y-6" aria-live="polite">
          <section aria-labelledby="analysis-totals" className="grid gap-4 sm:grid-cols-3">
            <h2 id="analysis-totals" className="sr-only">
              {i18n.incidents.totalsFor(analysis.filename)}
            </h2>
            {[
              { label: i18n.modules.rows, value: analysis.total_records },
              { label: i18n.modules.validRecords, value: analysis.valid_records },
              { label: i18n.modules.invalidOrIncomplete, value: analysis.invalid_records },
            ].map((tile) => (
              <div
                key={tile.label}
                className="rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{tile.label}</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums text-[color:var(--foreground)]">{format.number(tile.value)}</p>
              </div>
            ))}
          </section>

          <section className="grid gap-6 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5 md:grid-cols-2">
            <BarTable title={i18n.modules.categoryValid} rows={shareRows(analysis.by_category, locale)} />
            <BarTable title={i18n.modules.statusValid} rows={shareRows(analysis.by_status, locale)} />
            <BarTable title={i18n.modules.countryValid} rows={shareRows(analysis.by_country, locale)} />
            <div>
              <BarTable
                title={i18n.modules.satisfaction}
                rows={analysis.satisfaction.distribution.map((score) => ({
                  key: String(score.score),
                  label: `${score.score} · ${score.label}`,
                  value: score.count,
                }))}
              />
              <p className="mt-3 text-sm text-slate-600">
                {i18n.incidents.scoreSummary(
                  analysis.satisfaction.average === null
                    ? i18n.incidents.noScore
                    : `${format.number(analysis.satisfaction.average, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / 5`,
                  format.number(analysis.satisfaction.scored_records),
                  format.number(analysis.satisfaction.closed_records),
                )}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5">
            <h2 className="text-lg font-semibold text-[color:var(--foreground)]">{i18n.modules.invalidRecords}</h2>
            {analysis.invalid_rows.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">{i18n.modules.allRowsValid}</p>
            ) : (
              <>
                <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                  {triggered.map((rule) => (
                    <li
                      key={rule.rule}
                      className="rounded-full border border-[color:var(--border-soft)] px-3 py-1 text-slate-700"
                    >
                      {rule.label}: <strong>{rule.count}</strong>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-[color:var(--border-soft)] text-xs uppercase tracking-[0.12em] text-slate-500">
                      <tr>
                        <th scope="col" className="py-2 pr-4 font-semibold">
                          {i18n.modules.line}
                        </th>
                        <th scope="col" className="py-2 pr-4 font-semibold">
                          {i18n.modules.incident}
                        </th>
                        <th scope="col" className="py-2 font-semibold">
                          {i18n.modules.rulesBroken}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {analysis.invalid_rows.map((row) => (
                        <tr key={`${row.line}-${row.incident_id}`} className="border-b border-[color:var(--border-soft)]/60">
                          <td className="py-2 pr-4 tabular-nums">{row.line}</td>
                          <td className="py-2 pr-4 font-mono text-xs">{row.incident_id || i18n.incidents.noId}</td>
                          <td className="py-2">{row.rules.map((rule) => labels[rule] ?? rule).join(", ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <p className="text-sm text-slate-600">
            {i18n.incidents.seedBefore}{" "}
            <code className="font-mono text-xs">npm run seed:incidents</code>{i18n.incidents.seedAfter}{" "}
            <Link href="/incidents" className="font-semibold text-[color:var(--brand-primary)] hover:underline">
              {i18n.modules.incidents}
            </Link>
            .
          </p>
        </div>
      ) : null}
    </main>
  );
}
