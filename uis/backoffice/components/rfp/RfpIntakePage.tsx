"use client";

import type { Locale } from "@/lib/i18n/config";
import { formatDateTime as localDateTime } from "@/lib/i18n/format";

import { rfpLabel } from "@/lib/rfp";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { type ChangeEvent, type DragEvent, useEffect, useId, useMemo, useState } from "react";
import { StateMessage } from "@/components/common/StateMessage";
import { useRfpLive } from "@/components/rfp/RfpLiveContext";
import { RfpStatusBadge } from "@/components/rfp/RfpStatusBadge";
import {
  MAX_UPLOAD_MB,
  RFP_PATH,
  checkPdf,
  describeRfpError,
  isAnalyzing,
  isStaffOnlyError,
  isWorking,
  listPollDelay,
  listRfpTickets,
  stageLabel,
  uploadRfp,
  type RfpTicketSummary,
} from "@/lib/rfp";
import { mergeTickets } from "@/lib/rfp-live";

type UploadResult =
  | { name: string; state: "accepted"; ticketId: string }
  | { name: string; state: "refused"; message: string };

const secondaryButtonClass =
  "inline-flex min-h-10 items-center rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold text-[color:var(--brand-primary)] transition hover:border-[color:var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-offset-2";

function formatDate(value: string, locale: Locale): string {
  return localDateTime(locale, value, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * RFP intake (Milestone 9 Part 1): upload PDFs, one ticket each, and watch them
 * move from "Analyzing" to "Intake complete" or "Discarded" without reloading.
 *
 * New tickets, whoever registers them, are pushed by the live stream (Milestone 10,
 * `LiveProvider`): they join the list at once, with a "New" mark, without a reload and without
 * re-reading the list. The list is read from the API on arrival, after an upload, when a first or
 * resynced connection may have missed tickets (`snapshotEpoch`), and while a ticket is being
 * worked on, to follow its progress (`listPollDelay`).
 */
export function RfpIntakePage() {
  const { locale, t: i18n, format } = useI18n();
  const { live, snapshotEpoch, noteOwnUpload, markAllSeen } = useRfpLive();
  const [snapshot, setSnapshot] = useState<RfpTicketSummary[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [staffOnly, setStaffOnly] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [uploading, setUploading] = useState<string | null>(null);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputId = useId();
  const hintId = useId();

  useEffect(() => {
    let active = true;
    listRfpTickets()
      .then((items) => {
        if (!active) return;
        setSnapshot(items);
        setListError(null);
      })
      .catch((failure: unknown) => {
        if (!active) return;
        setStaffOnly(isStaffOnlyError(failure));
        setListError(describeRfpError(failure));
      });
    return () => {
      active = false;
    };
  }, [refresh, snapshotEpoch]);

  // The snapshot plus every pushed ticket it does not have yet: one row per ticket_id.
  const received = useMemo(() => live.received.map((arrival) => arrival.ticket), [live.received]);
  const tickets = useMemo(() => (snapshot ? mergeTickets(snapshot, received) : null), [snapshot, received]);

  // Follow the progress of tickets being analysed or drafted (a pushed ticket starts `analyzing`).
  useEffect(() => {
    if (!tickets || listError) return;
    const delay = listPollDelay(tickets);
    if (delay === null) return;
    const timer = setTimeout(() => setRefresh((value) => value + 1), delay);
    return () => clearTimeout(timer);
  }, [tickets, listError]);

  // Leaving the list means its new tickets were seen.
  useEffect(() => markAllSeen, [markAllSeen]);

  async function uploadFiles(files: File[]) {
    if (files.length === 0 || uploading) return;
    const outcomes: UploadResult[] = [];
    for (const file of files) {
      const problem = checkPdf(file);
      if (problem) {
        outcomes.push({ name: file.name, state: "refused", message: problem });
        continue;
      }
      setUploading(file.name);
      try {
        const ticket = await uploadRfp(file);
        // Shown in the list like any other, but never announced to the person who uploaded it.
        noteOwnUpload(ticket.ticket_id);
        outcomes.push({ name: file.name, state: "accepted", ticketId: ticket.ticket_id });
      } catch (failure: unknown) {
        outcomes.push({ name: file.name, state: "refused", message: describeRfpError(failure) });
        if (isStaffOnlyError(failure)) setStaffOnly(true);
      }
    }
    setUploading(null);
    setResults(outcomes);
    setRefresh((value) => value + 1);
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    void uploadFiles(files);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void uploadFiles(Array.from(event.dataTransfer.files));
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:px-10">
      <header className="mb-6 border-b border-[color:var(--border-soft)] pb-5">
        <p className="mb-2 text-sm font-medium text-slate-600">{i18n.modules.commercialTeam}</p>
        <h1 className="text-2xl font-semibold leading-tight">{i18n.modules.rfpIntake}</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          {i18n.rfp.intakeIntro}
        </p>
      </header>

      {staffOnly ? (
        <StateMessage tone="error">{i18n.rfp.intakeStaff}</StateMessage>
      ) : (
        <>
          <section aria-labelledby="upload-heading">
            <h2 id="upload-heading" className="sr-only">
              {i18n.modules.uploadRfPs}
            </h2>
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={`rounded-2xl border-2 border-dashed p-6 transition ${
                dragging
                  ? "border-[color:var(--brand-primary)] bg-blue-50"
                  : "border-[color:var(--border-soft)] bg-[color:var(--surface)]"
              }`}
            >
              <label htmlFor={inputId} className="block text-base font-semibold">
                {i18n.modules.dropRfp}
              </label>
              <p id={hintId} className="mt-1 text-sm text-slate-600">
                {i18n.rfp.uploadHint(MAX_UPLOAD_MB)}
              </p>
              <input
                id={inputId}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                disabled={uploading !== null}
                onChange={onPick}
                aria-describedby={hintId}
                className="mt-4 block w-full max-w-md text-sm text-slate-600 file:mr-4 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-0 file:bg-[color:var(--brand-primary)] file:px-5 file:py-2.5 file:text-sm file:font-semibold file:text-[color:var(--on-brand)] hover:file:bg-[color:var(--brand-secondary)] disabled:opacity-60"
              />
              <div aria-live="polite" className="mt-4 space-y-2">
                {uploading ? (
                  <StateMessage tone="info">
                    {i18n.modules.uploading} <span className="font-semibold">{uploading}</span>…
                  </StateMessage>
                ) : null}
                {!uploading
                  ? results.map((result, index) =>
                      result.state === "accepted" ? (
                        <StateMessage tone="success" key={`${result.name}-${index}`}>
                          {i18n.rfp.uploadAccepted(result.name)}{" "}
                          <Link href={`${RFP_PATH}/${result.ticketId}`} className="font-semibold underline">
                            {i18n.modules.openTicket}
                          </Link>
                        </StateMessage>
                      ) : (
                        <StateMessage tone="error" key={`${result.name}-${index}`}>
                          <span className="font-semibold">{result.name}</span>: {result.message}
                        </StateMessage>
                      ),
                    )
                  : null}
              </div>
            </div>
          </section>

          <section aria-labelledby="tickets-heading" className="mt-10">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="tickets-heading" className="text-lg font-semibold">
                {i18n.modules.tickets}
              </h2>
              <p className="text-sm text-slate-600" role="status">
                {tickets
                  ? i18n.rfp.ticketCount(tickets.length, format.number(tickets.length))
                  : listError
                    ? i18n.modules.ticketsUnavailable
                    : i18n.modules.loadingTickets}
              </p>
            </div>

            {listError ? (
              <div role="alert">
                <StateMessage tone="error">
                  {listError}
                  <div className="mt-3">
                    <button type="button" className={secondaryButtonClass} onClick={() => setRefresh((v) => v + 1)}>
                      {i18n.modules.retryAgain}
                    </button>
                  </div>
                </StateMessage>
              </div>
            ) : null}

            {tickets?.length === 0 ? (
              <StateMessage tone="info">{i18n.modules.noRfps}</StateMessage>
            ) : null}

            {tickets && tickets.length > 0 ? (
              <div className="overflow-x-auto border-y border-[color:var(--border-soft)] bg-[color:var(--surface)]">
                <table className="block w-full text-left text-sm sm:table sm:min-w-[760px]">
                  <caption className="sr-only">{i18n.modules.rfpNewest}</caption>
                  <thead className="hidden border-b border-[color:var(--border-soft)] bg-slate-50 text-slate-600 sm:table-header-group">
                    <tr>
                      {["Document", "Client", "Status", "Departments", "Uploaded"].map((label) => (
                        <th scope="col" key={label} className="px-3 py-3 font-semibold">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="block divide-y divide-slate-100 sm:table-row-group">
                    {tickets.map((ticket) => {
                      const isNew = live.unseen.includes(ticket.ticket_id);
                      return (
                      <tr
                        key={ticket.ticket_id}
                        className={`grid grid-cols-2 gap-3 p-4 sm:table-row sm:p-0 ${
                          isNew
                            ? "bg-[color:var(--brand-accent)]/10 motion-safe:animate-[rfp-row-arrived_2.4s_ease-out_forwards]"
                            : ""
                        }`}
                      >
                        <th
                          scope="row"
                          className={`col-span-2 min-w-0 break-words font-semibold sm:px-3 sm:py-4 ${
                            isNew ? "shadow-[inset_4px_0_0_0_var(--brand-accent)] pl-3" : ""
                          }`}
                        >
                          <Link
                            href={`${RFP_PATH}/${ticket.ticket_id}`}
                            className="text-[color:var(--brand-primary)] underline-offset-2 hover:underline"
                          >
                            {ticket.original_filename}
                          </Link>
                          {isNew ? (
                            <span className="ml-2 inline-flex items-center rounded-full bg-[color:var(--brand-accent)] px-2 py-0.5 align-middle text-[0.7rem] font-bold uppercase tracking-wide text-[color:var(--on-accent)]">
                              {i18n.modules.newLabel}
                            </span>
                          ) : null}
                        </th>
                        <td className="min-w-0 sm:px-3 sm:py-4">
                          <span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.client}</span>
                          {ticket.client_name ?? <span className="text-slate-500">{i18n.modules.notKnown}</span>}
                          {ticket.client_country ? (
                            <span className="block text-xs text-slate-600">
                              {rfpLabel("countries", ticket.client_country, locale)}
                            </span>
                          ) : null}
                        </td>
                        <td className="min-w-0 sm:px-3 sm:py-4">
                          <span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.status}</span>
                          <RfpStatusBadge status={ticket.status} />
                          {isWorking(ticket.status) || ticket.status === "waiting_for_approval" ? (
                            <span className="mt-1 block text-xs text-slate-600">{stageLabel(ticket.current_stage, locale)}</span>
                          ) : null}
                        </td>
                        <td className="min-w-0 sm:px-3 sm:py-4">
                          <span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.departments}</span>
                          {ticket.departments_needed.length > 0 ? (
                            ticket.departments_needed.map((id) => rfpLabel("departments", id, locale)).join(", ")
                          ) : (
                            <span className="text-slate-500">{isAnalyzing(ticket.status) ? i18n.modules.notDecided : i18n.modules.none}</span>
                          )}
                        </td>
                        <td className="min-w-0 sm:px-3 sm:py-4">
                          <span className="mb-1 block text-xs text-slate-600 sm:hidden">{i18n.modules.uploaded}</span>
                          <time dateTime={ticket.created_at}>{formatDate(ticket.created_at, locale)}</time>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        </>
      )}
    </main>
  );
}
