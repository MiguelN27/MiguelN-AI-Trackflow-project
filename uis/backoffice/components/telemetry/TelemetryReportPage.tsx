"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import { type FormEvent, useEffect, useState } from "react";
import { BarTable } from "@/components/common/BarTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StateMessage } from "@/components/common/StateMessage";
import {
  describeTelemetryReportError,
  eventTypeTotals,
  getReportTask,
  requestTelemetryReport,
  routeTotals,
  type TaskState,
  type TelemetryReport,
} from "@/lib/telemetry-report";

const POLL_MS = 2000;
const GIVE_UP_MS = 2 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The day after `day`: the API's end is exclusive, the form's last day is inclusive. */
function dayAfter(day: string): string {
  return isoDay(new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS));
}

/**
 * The technical report on backoffice telemetry (DEV-55): events per day, error rates,
 * latency per API route and which events the app sends, for a period. The request is
 * queued (`POST /telemetry/report`) and this page follows the task (`GET /tasks/{id}`)
 * until the worker has the report, so a long period never holds a request open.
 */
export function TelemetryReportPage() {
  const { t: i18n, format } = useI18n();
  // Read once, on the first render: the defaults are "the last seven days, today included".
  const [today] = useState(() => isoDay(new Date()));
  const [from, setFrom] = useState(() => isoDay(new Date(Date.now() - 6 * DAY_MS)));
  const [to, setTo] = useState(today);
  const [task, setTask] = useState<{ id: string; since: number } | null>(null);
  const [state, setState] = useState<TaskState | null>(null);
  const [report, setReport] = useState<TelemetryReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!task) return;
    let active = true;
    const timer = window.setInterval(() => {
      if (Date.now() - task.since > GIVE_UP_MS) {
        window.clearInterval(timer);
        if (active) {
          setTask(null);
          setTimedOut(true);
        }
        return;
      }
      getReportTask(task.id)
        .then((status) => {
          if (!active) return;
          setState(status.status);
          if (status.status === "success") {
            setReport(status.report);
            setTask(null);
          } else if (status.status === "failure") {
            setTask(null);
          }
        })
        .catch((failure: unknown) => {
          if (!active) return;
          setError(describeTelemetryReportError(failure));
          setTask(null);
        });
    }, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [task]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setTimedOut(false);
    setReport(null);
    if (!from || !to || from > to) {
      setError(i18n.modules.firstDayError);
      return;
    }
    try {
      const id = await requestTelemetryReport(from, dayAfter(to));
      setState("pending");
      setTask({ id, since: Date.now() });
    } catch (failure) {
      setState(null);
      setError(describeTelemetryReportError(failure));
    }
  }

  const working = task !== null;
  const types = report ? eventTypeTotals(report).slice(0, 10) : [];
  const routes = report ? routeTotals(report).slice(0, 12) : [];
  const errorClasses = report
    ? Object.entries(
        report.metrics.error_rate_by_type.reduce<Record<string, number>>((sum, row) => {
          sum[row.error_class] = (sum[row.error_class] ?? 0) + row.errors;
          return sum;
        }, {}),
      ).sort((a, b) => b[1] - a[1])
    : [];

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:px-10">
      <PageHeader section={i18n.navigation.sections.insights[0]} title={i18n.modules.telemetry}>
        {i18n.modules.telemetryIntro}
      </PageHeader>

      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-4 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5 sm:flex-row sm:items-end"
      >
        <label className="text-sm font-semibold">
          {i18n.modules.firstDay}
          <input
            type="date"
            value={from}
            max={today}
            onChange={(event) => setFrom(event.target.value)}
            className="mt-1 block rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-2 text-sm font-normal"
          />
        </label>
        <label className="text-sm font-semibold">
          {i18n.modules.lastDay}
          <input
            type="date"
            value={to}
            max={today}
            onChange={(event) => setTo(event.target.value)}
            className="mt-1 block rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-2 text-sm font-normal"
          />
        </label>
        <button
          type="submit"
          disabled={working}
          aria-busy={working}
          className="inline-flex min-h-11 items-center rounded-xl bg-[color:var(--brand-primary)] px-5 py-2 text-sm font-semibold text-[color:var(--on-brand)] transition hover:bg-[color:var(--brand-secondary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {working ? i18n.modules.preparing : i18n.modules.generateReport}
        </button>
        {state && state !== "success" ? (
          <p role="status" className={`text-sm ${state === "failure" ? "text-red-700" : "text-slate-600"}`}>
            {i18n.modules.telemetryTask[state]}
          </p>
        ) : null}
      </form>

      {error || timedOut ? (
        <StateMessage tone="error" className="mt-4">
          {timedOut ? i18n.modules.telemetryTimeout : error}
        </StateMessage>
      ) : null}

      {report ? (
        <div className="mt-6 space-y-6" aria-live="polite">
          <p className="text-sm text-slate-600">
            {i18n.modules.telemetryPeriod(
              format.date(report.period.from, { dateStyle: "medium", timeZone: "UTC" }),
              format.date(report.period.to, { dateStyle: "medium", timeZone: "UTC" }),
            )}
          </p>
          {report.metrics.events_per_day.length === 0 ? (
            <StateMessage tone="info">{i18n.modules.noEvents}</StateMessage>
          ) : (
            <>
              <section className="grid gap-6 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5 md:grid-cols-2">
                <BarTable
                  title={i18n.modules.eventsPerDay}
                  rows={report.metrics.events_per_day.map((day) => ({
                    key: day.date,
                    label: day.partial_day ? i18n.modules.telemetryPartial(day.date) : day.date,
                    value: day.events,
                    detail: i18n.modules.telemetrySessions(day.sessions, format.number(day.sessions)),
                  }))}
                />
                <BarTable
                  title={i18n.modules.mostFrequent}
                  rows={types.map((type) => ({ key: type.eventType, label: type.eventType, value: type.events }))}
                />
              </section>

              <section className="rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5">
                <h2 className="text-lg font-semibold text-[color:var(--foreground)]">{i18n.modules.telemetryRoutes}</h2>
                <div className="mt-3 overflow-x-auto">
                  <table className="min-w-full text-left text-sm tabular-nums">
                    <thead className="border-b border-[color:var(--border-soft)] text-xs uppercase tracking-[0.12em] text-slate-500">
                      <tr>
                        {i18n.modules.telemetryColumns.map((label) => (
                          <th key={label} scope="col" className="py-2 pr-4 font-semibold">
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {routes.map((route) => (
                        <tr key={route.route} className="border-b border-[color:var(--border-soft)]/60">
                          <th scope="row" className="py-1.5 pr-4 font-mono text-xs font-medium">
                            {route.route}
                          </th>
                          <td className="py-1.5 pr-4">{format.number(route.requests)}</td>
                          <td className="py-1.5 pr-4">{format.number(Math.round(route.p95))} ms</td>
                          <td className="py-1.5 pr-4">{format.percent(route.errorRate, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {errorClasses.length > 0 ? (
                  <p className="mt-3 text-sm text-slate-600">
                    {i18n.modules.errorsByClass}{" "}
                    {errorClasses.map(([errorClass, count]) => `${errorClass} ${format.number(count)}`).join(" · ")}
                  </p>
                ) : null}
              </section>
            </>
          )}
        </div>
      ) : null}
    </main>
  );
}
