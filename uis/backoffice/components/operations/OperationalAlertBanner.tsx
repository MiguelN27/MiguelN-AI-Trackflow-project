"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";
import type { Locale } from "@/lib/i18n/config";
import { formatDateTime } from "@/lib/i18n/format";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useOperationalAlerts } from "@/components/live/OperationsLiveContext";
import {
  OPERATIONS_PATH,
  alertDetail,
  bannerAlerts,
  describeAlertsError,
  finishBannerExit,
  reconcileBannerRows,
  resumedCopy,
  type BannerRow,
  type OperationalAlert,
} from "@/lib/operations-live";

const SHOWN = 3;
const RESUMED_VISIBLE_MS = 10_000;
const TICK_MS = 30_000;

export function WarningMark({ severity }: { severity: OperationalAlert["severity"] }) {
  const fill = severity === "critical" ? "var(--status-critical)" : "var(--status-warning)";
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0">
      <path d="M10 2.2 18.6 17a1 1 0 0 1-.87 1.5H2.27A1 1 0 0 1 1.4 17L10 2.2Z" fill={fill} />
      <path d="M10 7.5v4.6" stroke="#0b2247" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="10" cy="15" r="1.05" fill="#0b2247" />
    </svg>
  );
}

export function CriticalTag() {
  const { t: i18n } = useI18n();
  return (
    <span className="mr-2 inline-flex items-center rounded-md bg-[color:var(--status-critical)] px-1.5 py-0.5 align-middle text-[0.65rem] font-bold uppercase tracking-wide text-white">
      {i18n.modules.critical}
    </span>
  );
}

function clock(value: string, locale: Locale): string {
  return formatDateTime(locale, value, { hour: "2-digit", minute: "2-digit" });
}

/** "Acknowledge", or who took it and when. Shared by the banner and the alerts page. */
export function AcknowledgeControl({ alert, sizeClass = "" }: { alert: OperationalAlert; sizeClass?: string }) {
  const { locale, t: i18n } = useI18n();
  const { acknowledge } = useOperationalAlerts();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (alert.acknowledged_at) {
    return (
      <p className="text-xs text-slate-600">
        {i18n.modules.acknowledgedBy} <span className="font-semibold">{alert.acknowledged_by}</span> at{" "}
        {clock(alert.acknowledged_at, locale)}
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={pending}
        aria-busy={pending}
        onClick={() => {
          setPending(true);
          setError(null);
          acknowledge(alert.alert_id)
            .catch((failure: unknown) => setError(describeAlertsError(failure)))
            .finally(() => setPending(false));
        }}
        className={`inline-flex min-h-9 items-center rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] px-3 py-1.5 text-sm font-semibold text-[color:var(--brand-primary)] transition hover:border-[color:var(--brand-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${sizeClass}`}
      >
        {pending ? i18n.modules.acknowledging : i18n.modules.acknowledge}
      </button>
      {error ? (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Time that moves on by itself, for "for 2 h 14 min". Ticks only while something is shown. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, TICK_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [active]);
  return now;
}

// --- Banner motion -----------------------------------------------------------------------------
//
// An acknowledged alert confirms, then leaves: its check draws (CSS, 200 ms), holds a beat, the
// row slides left as it fades, and the gap closes as the slide ends. An alert that leaves for
// any other reason (pushed past the limit by a newer one, or its activity resumed) fades and
// closes at once, without the slide that means "acknowledged". A new alert opens in at the top
// with a brief tint. Reduced motion keeps the confirmation and the fades, without movement.
//
// While rows move, the other rows' buttons ignore the pointer (`data-settling`), until a short
// while after the list has settled: the next alert's Acknowledge lands where the last click
// was, and a double click must not acknowledge it too. The keyboard is not affected.

const ACK_HOLD_MS = 220;
const SLIDE_MS = 280;
/** A short, fixed slide: the row is out of sight before it would leave its column. */
const SLIDE_DISTANCE = "-96px";
/** The row is fully transparent at this share of the slide; the rest of the slide is unseen. */
const FADE_SHARE = 0.85;
const CLOSE_MS = 280;
/** The gap starts closing as soon as the row is out of sight, so the two read as one motion. */
const CLOSE_AT_MS = ACK_HOLD_MS + Math.round(SLIDE_MS * FADE_SHARE);
const QUIET_FADE_MS = 160;
const ENTER_MS = 320;
const TINT_MS = 1400;
/** How long the pointer stays held after the list has settled. */
const POINTER_GRACE_MS = 350;
/** `--ease-out` in globals.css: a confident arrival (the new row's card). */
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
/**
 * A gap opening or closing: a softer deceleration than `--ease-out`, whose exponential curve
 * reads as a snap and shoves the rows around it.
 */
const EASE_GAP = "cubic-bezier(0.33, 1, 0.68, 1)";
/** Accelerating away: the slide starts gently and leaves briskly. */
const EASE_AWAY = "cubic-bezier(0.3, 0, 0.8, 0.15)";
/** The fade holds the row visible through most of the slide, then lets it go. */
const EASE_FADE = "cubic-bezier(0.5, 0, 0.75, 0)";

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function canAnimate(element: Element | null): element is HTMLElement {
  return element instanceof HTMLElement && typeof element.animate === "function";
}

/** The row's height and bottom spacing, for opening or closing the gap it takes. */
function rowBox(row: HTMLElement): Keyframe {
  return { height: `${row.getBoundingClientRect().height}px`, paddingBottom: getComputedStyle(row).paddingBottom };
}

const COLLAPSED: Keyframe = { height: "0px", paddingBottom: "0px" };
/** An opening row clips its card, so the card never draws over the row below it. */
const CLIPPED: Keyframe = { overflow: "hidden" };

/**
 * The banner's Acknowledge button and the "Acknowledged" chip that replaces it share one box,
 * so the confirmation changes colour and content, never size.
 */
const CONTROL_SIZE = "min-w-[9.5rem] justify-center";

/** "Acknowledged", in place of the button, while the row confirms and slides away. */
function AcknowledgedChip() {
  const { t: i18n } = useI18n();
  return (
    <span
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800 ${CONTROL_SIZE}`}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4 shrink-0">
        <path
          className="alert-ack-check"
          pathLength={1}
          d="M3.5 8.5 6.5 11.5 12.5 4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {i18n.modules.acknowledged}
    </span>
  );
}

type BannerAlertRowProps = {
  row: BannerRow;
  now: number;
  /** The Acknowledge button of this row was pressed in this tab, from the keyboard or not. */
  onAcknowledgePress: (alertId: string, viaKeyboard: boolean) => void;
  /** The row has begun to leave: the banner decides where focus goes. */
  onExitStart: (alertId: string, element: HTMLElement) => void;
  /** The row's exit has played: it can be dropped. */
  onExited: (alertId: string) => void;
  /** Rows are about to move for this long: the banner holds the pointer meanwhile. */
  onMotion: (durationMs: number) => void;
};

function BannerAlertRow({ row, now, onAcknowledgePress, onExitStart, onExited, onMotion }: BannerAlertRowProps) {
  const { locale } = useI18n();
  const { alert, enter, exit } = row;
  const alertId = alert.alert_id;
  const rowRef = useRef<HTMLLIElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const tintRef = useRef<HTMLSpanElement>(null);

  // Opening in, once, for an alert that arrived after the page loaded. Before paint, so the
  // row never shows at full size first.
  useLayoutEffect(() => {
    const element = rowRef.current;
    const card = cardRef.current;
    if (!enter || !canAnimate(element) || !canAnimate(card)) return;
    const animations: Animation[] = [];
    const reduced = prefersReducedMotion();
    // The rows below move down now (at once with reduced motion, over ENTER_MS otherwise).
    onMotion(reduced ? 0 : ENTER_MS);
    if (reduced) {
      animations.push(card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "linear" }));
    } else {
      // The gap opens on the gentle curve; only the card itself arrives with `--ease-out`.
      animations.push(
        element.animate([{ ...COLLAPSED, ...CLIPPED }, { ...rowBox(element), ...CLIPPED }], {
          duration: ENTER_MS,
          easing: EASE_GAP,
        }),
      );
      animations.push(
        card.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], {
          duration: ENTER_MS,
          easing: EASE_OUT,
        }),
      );
    }
    if (canAnimate(tintRef.current)) {
      animations.push(tintRef.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TINT_MS, easing: "ease-out" }));
    }
    return () => animations.forEach((animation) => animation.cancel());
  }, [enter, onMotion]);

  // Leaving: played once per exit; a row shown again meanwhile cancels it and stands back up.
  useEffect(() => {
    const element = rowRef.current;
    const card = cardRef.current;
    if (exit === null || !element) return;
    onExitStart(alertId, element);
    if (!canAnimate(element) || !canAnimate(card)) {
      const timer = setTimeout(() => onExited(alertId), 0);
      return () => clearTimeout(timer);
    }
    const reduced = prefersReducedMotion();
    const acknowledged = exit === "acknowledged";
    const slides = acknowledged && !reduced;
    const hold = acknowledged ? ACK_HOLD_MS : 0;
    // Until the rows below have finished moving up (with reduced motion: once the row has faded).
    onMotion(reduced ? hold + QUIET_FADE_MS : acknowledged ? CLOSE_AT_MS + CLOSE_MS : CLOSE_MS);
    const animations = slides
      ? [
          card.animate([{ transform: "translateX(0)" }, { transform: `translateX(${SLIDE_DISTANCE})` }], {
            duration: SLIDE_MS,
            delay: hold,
            easing: EASE_AWAY,
            fill: "forwards",
          }),
          card.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: Math.round(SLIDE_MS * FADE_SHARE),
            delay: hold,
            easing: EASE_FADE,
            fill: "forwards",
          }),
        ]
      : [card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: QUIET_FADE_MS, delay: hold, easing: "linear", fill: "forwards" })];
    // Reduced motion: no closing glide; the row is removed once it has faded.
    if (!reduced) {
      animations.push(
        element.animate([rowBox(element), COLLAPSED], {
          duration: CLOSE_MS,
          delay: acknowledged ? CLOSE_AT_MS : 0,
          easing: EASE_GAP,
          fill: "forwards",
        }),
      );
    }
    let active = true;
    Promise.all(animations.map((animation) => animation.finished)).then(
      () => {
        if (active) onExited(alertId);
      },
      () => undefined, // cancelled: the row was shown again, or the banner went away
    );
    return () => {
      active = false;
      animations.forEach((animation) => animation.cancel());
    };
  }, [exit, alertId, onExitStart, onExited, onMotion]);

  const leaving = exit !== null;
  return (
    <li
      ref={rowRef}
      data-alert-row={alertId}
      data-leaving={leaving || undefined}
      // On its way out the row is not a control any more, and not read twice.
      inert={leaving}
      aria-hidden={leaving || undefined}
      // Leaving, the row clips top and bottom only: its closing gap never shows the card over
      // its neighbours, and the sliding card is not cut at the column's edge (it fades out in
      // the margin).
      className={`pb-2 ${leaving ? "overflow-x-visible overflow-y-clip" : ""}`}
    >
      <div
        ref={cardRef}
        className={`relative isolate flex flex-wrap items-start gap-3 rounded-xl border border-[color:var(--border-soft)] border-l-4 px-3 py-2 ${
          alert.severity === "critical"
            ? "border-l-[color:var(--status-critical)]"
            : "border-l-[color:var(--status-warning)]"
        }`}
      >
        {enter ? (
          <span
            ref={tintRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-0 ${
              alert.severity === "critical"
                ? "bg-[color:var(--status-critical)]/10"
                : "bg-[color:var(--status-warning)]/15"
            }`}
          />
        ) : null}
        <WarningMark severity={alert.severity} />
        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-[color:var(--foreground)]">
            {alert.severity === "critical" ? <CriticalTag /> : null}
            {alert.label}
          </p>
          <p className="mt-0.5 break-words text-xs text-slate-600">{alertDetail(alert, now, locale)}</p>
        </div>
        {exit === "acknowledged" ? (
          <AcknowledgedChip />
        ) : (
          // A click with `detail` 0 is a keyboard activation (Enter or Space on the button).
          <div onClickCapture={(event) => onAcknowledgePress(alertId, event.detail === 0)}>
            <AcknowledgeControl alert={alert} sizeClass={CONTROL_SIZE} />
          </div>
        )}
      </div>
    </li>
  );
}

/** Focus for a keyboard user whose row just left: the next alert's button, or the page. */
function moveFocusOnFrom(leaving: HTMLElement) {
  const rows = Array.from(leaving.parentElement?.querySelectorAll<HTMLElement>("[data-alert-row]") ?? []);
  const index = rows.indexOf(leaving);
  const staying = [...rows.slice(index + 1), ...rows.slice(0, Math.max(index, 0)).reverse()].filter(
    (row) => !("leaving" in row.dataset),
  );
  const next = staying[0]?.querySelector<HTMLElement>("button");
  if (next) {
    next.focus();
    return;
  }
  // The banner is closing: the page itself, without scrolling it.
  const main = document.querySelector<HTMLElement>("main");
  if (!main) return;
  if (!main.hasAttribute("tabindex")) {
    main.setAttribute("tabindex", "-1");
    main.addEventListener("blur", () => main.removeAttribute("tabindex"), { once: true });
  }
  main.focus({ preventScroll: true });
}

/**
 * Operational inactivity alerts, under the header on every backoffice page while any waits for
 * someone to take it in charge: what did not happen, for how long, against what was expected.
 * The newest is always at the top. It is a strip with warning marks, not a floating card, so it
 * never reads as a new RFP.
 *
 * Once anyone acknowledges an alert it leaves the banner, in every tab at once (the stream
 * carries the acknowledgement), and stays listed on the alerts page with who took it. When its
 * activity returns, a short "resumed" line replaces it.
 *
 * Screen readers hear a change in the set of alerts once (the polite region below), never the
 * durations ticking.
 */
export function OperationalAlertBanner() {
  const { locale, t: i18n } = useI18n();
  const { enabled, alerts, dismissResumed } = useOperationalAlerts();
  const waiting = bannerAlerts(alerts);
  const shown = waiting.slice(0, SHOWN);
  const now = useNow(enabled && waiting.length > 0);
  const pressedHere = useRef<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const settledAt = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The rows on screen: the alerts shown, plus those still playing their exit. Adjusted while
  // rendering whenever what is shown changes (React's pattern for state that follows props).
  const shownKey = shown.map((alert) => alert.alert_id).join(" ");
  const [rows, setRows] = useState<BannerRow[]>([]);
  const [tracked, setTracked] = useState({ key: "", loaded: false });
  if (tracked.key !== shownKey || tracked.loaded !== alerts.loaded) {
    // Arrivals open in only once the page's first snapshot is in.
    const animateArrivals = tracked.loaded;
    setTracked({ key: shownKey, loaded: alerts.loaded });
    setRows((current) => reconcileBannerRows(current, shown, alerts, animateArrivals));
  }

  // A pointer user keeps their place (the browser resumes Tab from where the row was); a
  // keyboard user is carried to the next alert, so several can be acknowledged in a row.
  const onAcknowledgePress = useCallback((alertId: string, viaKeyboard: boolean) => {
    pressedHere.current = viaKeyboard ? alertId : null;
  }, []);
  const onExitStart = useCallback((alertId: string, element: HTMLElement) => {
    if (pressedHere.current !== alertId) return;
    pressedHere.current = null;
    // Only for the person who pressed it, and only if they have not moved on meanwhile.
    const active = document.activeElement;
    if (active === null || active === document.body || element.contains(active)) moveFocusOnFrom(element);
  }, []);
  const onExited = useCallback((alertId: string) => setRows((current) => finishBannerExit(current, alertId)), []);
  // While rows move, and a short while after, the buttons ignore the pointer (`data-settling`
  // in globals.css). An attribute set directly: holding the pointer re-renders nothing.
  const onMotion = useCallback((durationMs: number) => {
    const list = listRef.current;
    if (!list) return;
    settledAt.current = Math.max(settledAt.current, Date.now() + durationMs + POINTER_GRACE_MS);
    list.dataset.settling = "true";
    const release = () => {
      const left = settledAt.current - Date.now();
      if (left > 0) {
        settleTimer.current = setTimeout(release, left);
        return;
      }
      settleTimer.current = null;
      delete list.dataset.settling;
    };
    if (settleTimer.current === null) settleTimer.current = setTimeout(release, durationMs + POINTER_GRACE_MS);
  }, []);
  useEffect(
    () => () => {
      if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    },
    [],
  );

  useEffect(() => {
    const timers = alerts.resumed.map((alert) =>
      setTimeout(() => dismissResumed(alert.alert_id), RESUMED_VISIBLE_MS),
    );
    return () => timers.forEach(clearTimeout);
  }, [alerts.resumed, dismissResumed]);

  if (!enabled) return null;
  const announcement = waiting[0]
    ? `${waiting.length} operational ${waiting.length === 1 ? "alert" : "alerts"} to acknowledge. Newest: ${waiting[0].label}.`
    : alerts.resumed[0]
      ? `${resumedCopy(alerts.resumed[0], locale)}.`
      : Object.keys(alerts.open).length > 0
        ? "Every open operational alert is acknowledged."
        : "";
  // Every row is on its way out and nothing else is shown: the banner closes with the last one.
  const closing = rows.length > 0 && rows.every((row) => row.exit !== null) && alerts.resumed.length === 0;
  const closingDelay = rows.some((row) => row.exit === "acknowledged") ? CLOSE_AT_MS : 0;

  return (
    <>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
      {rows.length > 0 || alerts.resumed.length > 0 ? (
        <div
          className="alert-banner"
          // Read once, when the banner appears: it glides open for a live arrival only. Alerts
          // already open when the page loads appear at once.
          data-opening={rows.some((row) => row.enter && row.exit === null) || undefined}
          data-closing={closing || undefined}
          style={{ transitionDelay: closing ? `${closingDelay}ms` : undefined }}
        >
          <div>
            <section
              aria-label={i18n.modules.operationsAlerts}
              className="border-b border-[color:var(--border-soft)] bg-[color:var(--surface)]"
            >
              <div className="mx-auto w-full max-w-6xl space-y-2 px-4 py-3 sm:px-6 md:px-10">
                {rows.length > 0 ? (
                  // Each row carries its own bottom spacing (the last one included), so a closing
                  // row takes its gap with it and what follows the list moves up, never over it.
                  <ul ref={listRef} className="mb-0">
                    {rows.map((row) => (
                      <BannerAlertRow
                        key={row.alert.alert_id}
                        row={row}
                        now={now}
                        onAcknowledgePress={onAcknowledgePress}
                        onExitStart={onExitStart}
                        onExited={onExited}
                        onMotion={onMotion}
                      />
                    ))}
                  </ul>
                ) : null}
                {alerts.resumed.map((alert) => (
                  <p
                    key={alert.alert_id}
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                  >
                    <span aria-hidden="true">✓</span>
                    <span className="min-w-0 flex-1 break-words">
                      {resumedCopy(alert, locale)}
                      {alert.resolved_at ? ` · ${clock(alert.resolved_at, locale)}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => dismissResumed(alert.alert_id)}
                      className="rounded-lg px-2 py-1 text-xs font-semibold underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {i18n.modules.dismiss}
                    </button>
                  </p>
                ))}
                {rows.length > 0 ? (
                  <Link
                    href={OPERATIONS_PATH}
                    className="inline-block text-sm font-semibold text-[color:var(--brand-primary)] underline-offset-2 hover:underline"
                  >
                    {waiting.length > SHOWN ? `+${waiting.length - SHOWN} more · View all alerts` : i18n.modules.viewAllAlerts}
                  </Link>
                ) : null}
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </>
  );
}
