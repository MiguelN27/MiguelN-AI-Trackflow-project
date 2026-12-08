"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/common/Icon";
import { ConnectionPill, TrackyChat } from "@/components/tracky/TrackyChat";
import { useTracky } from "@/components/tracky/TrackyProvider";
import { TrackyMark } from "@/components/tracky/TrackyMark";
import { setWidgetState, showsTrackyBubble, TRACKY_PATH } from "@/lib/tracky";

const headerButtonClass =
  "inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-white transition-colors hover:bg-white/15";

/**
 * Tracky on every page: a round bubble in the bottom-right corner that opens the chat
 * panel above it. Minimize goes back to the bubble and keeps the conversation; Close ends
 * it. Hidden where it would be in the way: the Tracky page (which shows the same chat)
 * and the sign-in pages.
 */
export function TrackyWidget() {
  const { t: i18n } = useI18n();
  const { locale } = useI18n();
  const pathname = usePathname();
  const { widget, unread, session, connection, openWidget, minimizeWidget, closeWidget } = useTracky();
  const bubble = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const returnFocus = useRef(false);
  const titleId = useId();
  const open = widget === "open";

  // The home page's film keeps its route rail pinned to the bottom of the screen; while
  // it is there the bubble sits just above it rather than over its last stop. Tagged
  // with the page it was seen on, so it never lifts the bubble anywhere else.
  const [railSeenOn, setRailSeenOn] = useState<string | null>(null);
  useEffect(() => {
    const rail = document.querySelector("[data-route-rail]");
    if (!rail || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setRailSeenOn(entry.isIntersecting ? pathname : null),
      // Only the strip at the bottom of the screen where the bubble sits.
      { rootMargin: `-${Math.max(0, window.innerHeight - 96)}px 0px 0px 0px` },
    );
    observer.observe(rail);
    return () => observer.disconnect();
  }, [pathname, locale]);
  const aboveRail = railSeenOn !== null && railSeenOn === pathname;

  // Opening puts focus in the panel (the message box takes it once it can be used);
  // minimizing or closing gives it back to the bubble.
  useEffect(() => {
    if (open) {
      panel.current?.focus();
    } else if (returnFocus.current) {
      returnFocus.current = false;
      bubble.current?.focus();
    }
  }, [open]);

  if (!showsTrackyBubble(pathname)) return null;

  function minimize() {
    returnFocus.current = true;
    minimizeWidget();
  }

  function close() {
    returnFocus.current = true;
    closeWidget();
  }

  if (!open) {
    return (
      <button
        ref={bubble}
        type="button"
        onClick={openWidget}
        aria-label={unread ? i18n.tracky.chatUnread : i18n.tracky.chat}
        title={i18n.tracky.chat}
        className={`fixed right-4 z-50 flex rounded-full shadow-[var(--shadow-overlay)] ring-2 ring-[color:var(--board)] transition-[bottom,scale] duration-200 sm:right-6 motion-safe:hover:scale-105 motion-reduce:transition-none ${
          aboveRail ? "bottom-[4.5rem]" : "bottom-4 sm:bottom-6"
        }`}
      >
        <TrackyMark className="h-14 w-14" />
        {unread ? (
          <span
            aria-hidden="true"
            className="absolute top-0 right-0 h-3.5 w-3.5 rounded-full bg-[color:var(--brand-accent)] ring-2 ring-white"
          />
        ) : null}
      </button>
    );
  }

  return (
    <section
      ref={panel}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          minimize();
        }
      }}
      className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-[12px] border border-[color:var(--hairline)] bg-[color:var(--surface)] shadow-[var(--shadow-overlay)] outline-none sm:inset-x-auto sm:right-6 sm:bottom-6 sm:h-[min(560px,calc(100dvh-var(--nav-h)-3rem))] sm:w-[380px] sm:rounded-[var(--radius-panel)] motion-safe:animate-[tracky-in_200ms_var(--ease-out)]"
    >
      <header className="flex items-center gap-3 bg-[color:var(--board)] px-3 py-2.5 text-white [--focus-ring:#ffffff]">
        <TrackyMark className="h-9 w-9" />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-lg">
            Tracky
          </h2>
          {session.status === "signed-in" ? (
            <ConnectionPill connection={connection} tone="board" />
          ) : (
            <p className="text-xs text-[#dce6fb]">{i18n.tracky.aiSupport}</p>
          )}
        </div>
        <Link
          href={TRACKY_PATH}
          onClick={() => setWidgetState("minimized")}
          aria-label={i18n.tracky.fullPage}
          title={i18n.tracky.fullPageTitle}
          className={headerButtonClass}
        >
          <Icon name="expand" className="h-4 w-4" />
        </Link>
        <button
          type="button"
          onClick={minimize}
          aria-label={i18n.tracky.minimize}
          title={i18n.tracky.minimizeTitle}
          className={headerButtonClass}
        >
          <Icon name="minus" className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={close}
          aria-label={i18n.tracky.close}
          title={i18n.tracky.closeTitle}
          className={headerButtonClass}
        >
          <Icon name="cross" className="h-4 w-4" />
        </button>
      </header>
      <div className="min-h-0 flex-1">
        <TrackyChat variant="widget" autoFocus />
      </div>
    </section>
  );
}
