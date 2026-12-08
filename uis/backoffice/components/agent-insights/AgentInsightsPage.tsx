"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { BarTable } from "@/components/common/BarTable";
import { PageHeader } from "@/components/common/PageHeader";
import { StateMessage } from "@/components/common/StateMessage";
import {
  AGENT_INSIGHTS_PATH,
  type AgentMemory,
  describeInsightsError,
  getAgentMemories,
  getGuardrailSummary,
  type GuardrailSummary,
  humanize,
  isRunId,
} from "@/lib/agent-insights";

const PERIODS = [
  { id: "24h", label: "Last 24 hours", hours: 24 },
  { id: "7d", label: "Last 7 days", hours: 24 * 7 },
  { id: "30d", label: "Last 30 days", hours: 24 * 30 },
  { id: "all", label: "All time", hours: null },
] as const;

type PeriodId = (typeof PERIODS)[number]["id"];

function sinceFor(period: PeriodId): string | undefined {
  const hours = PERIODS.find((item) => item.id === period)?.hours;
  return hours ? new Date(Date.now() - hours * 3600 * 1000).toISOString() : undefined;
}

/**
 * What the first-line CX agent did with what it was asked: how often each guardrail fired
 * (refusals, quarantined text, output corrections), the team memories it may recall, and a
 * way into one run's full trace. Staff only, like the API routes behind it.
 */
export function AgentInsightsPage() {
  const { t: i18n, format } = useI18n();
  const formatDate = (value: string) => Number.isNaN(Date.parse(value)) ? value : format.dateTime(value, undefined, "en-GB");
  const router = useRouter();
  const [period, setPeriod] = useState<PeriodId>("7d");
  const [summary, setSummary] = useState<GuardrailSummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [memories, setMemories] = useState<AgentMemory[] | null>(null);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [runId, setRunId] = useState("");
  const [runError, setRunError] = useState(false);

  useEffect(() => {
    let active = true;
    getGuardrailSummary(sinceFor(period))
      .then((data) => {
        if (active) {
          setSummary(data);
          setSummaryError(null);
        }
      })
      .catch((failure: unknown) => {
        if (active) setSummaryError(describeInsightsError(failure));
      });
    return () => {
      active = false;
    };
  }, [period]);

  useEffect(() => {
    let active = true;
    getAgentMemories()
      .then((data) => {
        if (active) setMemories(data);
      })
      .catch((failure: unknown) => {
        if (active) setMemoryError(describeInsightsError(failure));
      });
    return () => {
      active = false;
    };
  }, []);

  function openRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isRunId(runId)) {
      setRunError(true);
      return;
    }
    router.push(`${AGENT_INSIGHTS_PATH}/runs/${encodeURIComponent(runId.trim())}`);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:px-10">
      <PageHeader section={i18n.navigation.sections.insights[0]} title={i18n.modules.agentInsights}>
        {i18n.modules.insightsIntro} {i18n.modules.insightTraceBefore}{" "}
        <Link href="/knowledge" className="font-semibold text-[color:var(--brand-primary)] hover:underline">
          Tracky
        </Link>{" "}
        {i18n.modules.insightTraceAfter}
      </PageHeader>

      <section className="rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[color:var(--foreground)]">{i18n.modules.guardrailTriggers}</h2>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            {i18n.modules.period}
            <select
              value={period}
              onChange={(event) => setPeriod(event.target.value as PeriodId)}
              className="rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-1.5 text-sm"
            >
              {PERIODS.map((item) => (
                <option key={item.id} value={item.id}>
                  {i18n.modules.insightPeriods[item.id]}
                </option>
              ))}
            </select>
          </label>
        </div>
        {summaryError ? (
          <StateMessage tone="error" className="mt-3">
            {summaryError}
          </StateMessage>
        ) : null}
        {!summary && !summaryError ? <p className="mt-3 text-sm text-slate-600">{i18n.modules.loading}</p> : null}
        {summary ? (
          summary.total === 0 ? (
            <p className="mt-3 text-sm text-slate-600">{i18n.modules.noGuardrail}</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-slate-600">
                {i18n.modules.insightTriggers(format.number(summary.total), format.number(summary.runs), summary.runs === 1)}
              </p>
              <div className="mt-4 grid gap-6 md:grid-cols-2">
                <BarTable
                  title={i18n.modules.byGuardrail}
                  rows={Object.entries(summary.by_guardrail)
                    .sort((a, b) => b[1] - a[1])
                    .map(([key, value]) => ({ key, label: humanize(key), value }))}
                />
                <BarTable
                  title={i18n.modules.byFailure}
                  rows={Object.entries(summary.by_failure_type)
                    .sort((a, b) => b[1] - a[1])
                    .map(([key, value]) => ({ key, label: humanize(key), value }))}
                />
              </div>
            </>
          )
        ) : null}
      </section>

      <section className="mt-6 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5">
        <h2 className="text-lg font-semibold text-[color:var(--foreground)]">{i18n.modules.teamMemories}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {i18n.modules.insightMemories}
        </p>
        {memoryError ? (
          <StateMessage tone="error" className="mt-3">
            {memoryError}
          </StateMessage>
        ) : null}
        {memories && memories.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">{i18n.modules.insightNoMemories}</p>
        ) : null}
        {memories && memories.length > 0 ? (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-[color:var(--border-soft)] text-xs uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  {i18n.modules.insightMemoryColumns.map((label) => (
                    <th key={label} scope="col" className="py-2 pr-4 font-semibold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {memories.map((memory) => (
                  <tr key={memory.memory_id} className="border-b border-[color:var(--border-soft)]/60 align-top">
                    <td className="max-w-md py-2 pr-4">{memory.content}</td>
                    <td className="py-2 pr-4">{humanize(memory.category)}</td>
                    <td className="py-2 pr-4">{memory.scope}</td>
                    <td className="py-2 pr-4 text-xs text-slate-600">
                      {formatDate(memory.approved_at)}
                      <span className="block font-mono">{memory.approved_by}</span>
                    </td>
                    <td className="py-2 pr-4 text-xs text-slate-600">{formatDate(memory.valid_until)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className="mt-6 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-5">
        <h2 className="text-lg font-semibold text-[color:var(--foreground)]">{i18n.modules.openRun}</h2>
        <form onSubmit={openRun} noValidate className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-semibold">
            {i18n.modules.runId}
            <input
              value={runId}
              onChange={(event) => {
                setRunId(event.target.value);
                setRunError(false);
              }}
              placeholder="3f2b6c1e-…"
              aria-invalid={runError ? true : undefined}
              aria-describedby={runError ? "run-id-error" : undefined}
              className="mt-1 block w-full rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-2 font-mono text-sm font-normal"
            />
          </label>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center rounded-xl border border-[color:var(--border-soft)] px-5 py-2 text-sm font-semibold text-[color:var(--brand-primary)] transition hover:bg-[color:var(--brand-primary)]/5"
          >
            {i18n.modules.openTrace}
          </button>
        </form>
        {runError ? (
          <p id="run-id-error" className="mt-2 text-sm text-red-700">
            {i18n.modules.insightRunHint}
          </p>
        ) : null}
      </section>
    </main>
  );
}
