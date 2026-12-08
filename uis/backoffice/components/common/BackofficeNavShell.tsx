"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { LanguageSwitch } from "@/components/common/LanguageSwitch";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { isStaff } from "@/lib/access";
import { LOGIN_PATH } from "@/lib/auth-storage";
import {
  accountLinks,
  activeHref,
  DASHBOARD_PATH,
  homeFor,
  type NavSection,
  sectionsFor,
  WEBSITE_URL,
} from "@/lib/navigation";
import type { UserRole } from "@/types/auth";

type Account = {
  email: string;
  onSignOut: () => void;
};

type BackofficeNavShellProps = {
  /**
   * The signed-in account's role. Absent on the sign-in screens, where the header shows the
   * wordmark only: no destination is listed before a staff member has signed in.
   */
  role?: UserRole | null;
  /** The signed-in account, for the account menu. */
  account?: Account;
  /**
   * A count shown on a link (and summed on its section), keyed by href: new RFP tickets on
   * "RFP intake", open alerts nobody has taken in charge on "Alerts". Zero shows nothing.
   */
  counts?: Partial<Record<string, number>>;
  /** Live status shown before the account menu (the RFP stream's connection state). */
  live?: ReactNode;
};

const ACCOUNT_MENU = "account";
const MOBILE_MENU = "mobile";

/**
 * The website's logo (`uis/website/public/trackflow-logo.png`), cut to the square its header
 * shows and sized for 40 px at 3x: 12 KB instead of the 372 KB original.
 */
const LOGO_SRC = "/trackflow-logo-mark.png";

/** Three bars: the "Menu" button's face on the narrowest phones (its text stays for readers). */
function MenuGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="hidden h-4 w-4 max-[379px]:block">
      <path
        d="M2.5 4h11M2.5 8h11M2.5 12h11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PersonGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 shrink-0 sm:hidden">
      <circle cx="8" cy="5.5" r="2.75" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M2.75 14c.6-2.6 2.7-4.25 5.25-4.25s4.65 1.65 5.25 4.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CountBadge({ count }: { count: number }) {
  const { t } = useI18n();
  if (count <= 0) {
    return null;
  }
  return (
    <span className="inline-grid h-5 min-w-5 place-items-center rounded-full bg-[color:var(--brand-accent)] px-1.5 text-[0.7rem] font-bold leading-none text-[color:var(--on-accent)]">
      {count}
      <span className="sr-only">{t.nav.countNew}</span>
    </span>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
    >
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function sectionCount(section: NavSection, counts: Partial<Record<string, number>>): number {
  return section.links.reduce((sum, link) => sum + (counts[link.href] ?? 0), 0);
}

const linkBase = "whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition";
const linkIdle =
  "text-slate-600 hover:bg-[color:var(--brand-primary)]/5 hover:text-[color:var(--brand-primary)]";
const linkActive = "bg-[color:var(--brand-primary)]/10 text-[color:var(--brand-primary)]";

/**
 * The backoffice header: the company logo (back to the public website), the sections of
 * `lib/navigation.ts` as disclosure menus, live status, the account menu, and the Backoffice
 * wordmark in the right corner (to the backoffice home).
 *
 * Staff see Dashboard plus one menu per section they may open (Operations, Incidents &
 * support, Commercial, Insights, and Admin for admins). A customer account sees the support
 * assistant and its account menu only. The sign-in screens show the logo and the wordmark
 * alone, so anyone there can go back to the website.
 *
 * One menu is open at a time. Escape closes it and returns focus to its button; a click
 * outside the header, or a navigation, closes it too. Below the `xl` breakpoint the sections
 * fold into a single "Menu" panel, and below `sm` the account button shows a glyph instead of
 * the email, which moves into its menu.
 */
export function BackofficeNavShell({ role, account, counts = {}, live }: BackofficeNavShellProps) {
  const { t } = useI18n();
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  // The open menu belongs to the page it was opened on, so navigating closes it without
  // an effect that sets state.
  const [menu, setMenu] = useState<{ id: string; path: string } | null>(null);
  const openId = menu !== null && menu.path === pathname ? menu.id : null;

  const signedIn = role != null;
  const staff = isStaff(role);
  const sections = sectionsFor(role, t.navigation);
  const accountDestinations = accountLinks(t.navigation);
  const hrefs = [
    ...(staff ? [DASHBOARD_PATH] : []),
    ...sections.flatMap((section) => section.links.map((link) => link.href)),
    ...(signedIn ? accountDestinations.map((link) => link.href) : []),
  ];
  const currentHref = activeHref(pathname, hrefs);

  useEffect(() => {
    if (openId === null) {
      return;
    }
    function onPointerDown(event: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenu(null);
      }
    }
    // Keyboard users leave a menu by tabbing out of the header; that closes it too.
    function onFocusIn(event: FocusEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenu(null);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        const button = document.getElementById(`nav-button-${openId}`);
        setMenu(null);
        button?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openId]);

  function toggle(id: string) {
    setMenu(openId === id ? null : { id, path: pathname });
  }

  // Following any header link closes the menu. Without this, coming back to the page a menu
  // was opened on (the wordmark leads home) would show that menu open again.
  function close() {
    setMenu(null);
  }

  function navLink(href: string, label: string, extraClass = "") {
    const isActive = href === currentHref;
    return (
      <Link
        href={href}
        onClick={close}
        aria-current={isActive ? "page" : undefined}
        className={`flex items-center gap-1.5 ${linkBase} ${isActive ? linkActive : linkIdle} ${extraClass}`}
      >
        {label}
        <CountBadge count={counts[href] ?? 0} />
      </Link>
    );
  }

  function sectionPanel(section: NavSection) {
    return (
      <ul className="space-y-0.5">
        {section.links.map((link) => {
          const isActive = link.href === currentHref;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={close}
                aria-current={isActive ? "page" : undefined}
                className={`block rounded-xl px-3 py-2 transition ${
                  isActive
                    ? "bg-[color:var(--brand-primary)]/10"
                    : "hover:bg-[color:var(--brand-primary)]/5"
                }`}
              >
                <span
                  className={`flex items-center gap-1.5 text-sm font-semibold ${
                    isActive ? "text-[color:var(--brand-primary)]" : "text-[color:var(--foreground)]"
                  }`}
                >
                  {link.label}
                  <CountBadge count={counts[link.href] ?? 0} />
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">{link.description}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 border-b border-[color:var(--border-soft)] bg-[color:var(--surface)]/90 backdrop-blur"
    >
      <nav
        aria-label={t.nav.backoffice}
        className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-6 py-3 sm:gap-3 md:px-10"
      >
        {/* A separate app: a plain anchor in the same tab, like "Main website" in the account menu. */}
        <a
          href={WEBSITE_URL}
          onClick={close}
          title={t.nav.logo}
          className="group shrink-0 rounded-[var(--radius-control)]"
        >
          <Image
            src={LOGO_SRC}
            alt={t.nav.logo}
            width={40}
            height={40}
            unoptimized
            loading="eager"
            className="h-9 w-9 rounded-[var(--radius-control)] bg-white ring-1 ring-[color:var(--border-soft)] transition-shadow group-hover:ring-2 group-hover:ring-[color:var(--brand-primary)]/40 sm:h-10 sm:w-10"
          />
        </a>

        {signedIn ? (
          <ul className="hidden flex-1 items-center gap-1 xl:flex">
            {staff ? <li>{navLink(DASHBOARD_PATH, t.nav.dashboard)}</li> : null}
            {sections.map((section) => {
              if (!staff) {
                // A customer has no sections to browse, only its few destinations.
                return section.links.map((link) => <li key={link.href}>{navLink(link.href, link.label)}</li>);
              }
              const isOpen = openId === section.id;
              const holdsCurrent = section.links.some((link) => link.href === currentHref);
              return (
                <li key={section.id} className="relative">
                  <button
                    type="button"
                    id={`nav-button-${section.id}`}
                    aria-expanded={isOpen}
                    aria-controls={`nav-menu-${section.id}`}
                    onClick={() => toggle(section.id)}
                    className={`flex items-center gap-1.5 ${linkBase} ${
                      holdsCurrent || isOpen ? linkActive : linkIdle
                    }`}
                  >
                    {section.label}
                    <CountBadge count={sectionCount(section, counts)} />
                    <Chevron open={isOpen} />
                  </button>
                  {isOpen ? (
                    <div
                      id={`nav-menu-${section.id}`}
                      className="absolute left-0 top-full z-40 mt-2 w-80 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-2 shadow-[0_18px_50px_rgba(15,23,42,0.14)]"
                    >
                      <p className="px-3 pb-2 pt-1 text-xs text-slate-500">{section.description}</p>
                      {sectionPanel(section)}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          {signedIn ? (
            <>
              {live}
              {account ? (
                // Below `sm` the menu hangs from the header, not the button: the button sits
                // too far from the right edge there for a 16 rem menu to fit on screen.
                <div className="min-w-0 max-sm:shrink-0 sm:relative">
                  <button
                    type="button"
                    id={`nav-button-${ACCOUNT_MENU}`}
                    aria-expanded={openId === ACCOUNT_MENU}
                    aria-controls={`nav-menu-${ACCOUNT_MENU}`}
                    onClick={() => toggle(ACCOUNT_MENU)}
                    className={`flex min-w-0 max-w-[14rem] items-center gap-1.5 rounded-xl border border-[color:var(--border-soft)] px-2.5 py-2 text-sm font-semibold transition sm:px-3 ${
                      openId === ACCOUNT_MENU ? linkActive : linkIdle
                    }`}
                  >
                    <span className="sr-only">{t.nav.accountMenu}</span>
                    <PersonGlyph />
                    <span className="truncate font-mono text-xs max-sm:sr-only">{account.email}</span>
                    <Chevron open={openId === ACCOUNT_MENU} />
                  </button>
                  {openId === ACCOUNT_MENU ? (
                    <div
                      id={`nav-menu-${ACCOUNT_MENU}`}
                      className="absolute right-6 top-full z-40 mt-2 w-64 rounded-2xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-2 shadow-[0_18px_50px_rgba(15,23,42,0.14)] sm:right-0"
                    >
                      <p className="px-3 pb-2 pt-1 text-xs text-slate-500">
                        {role === "admin" ? t.nav.signedInAdmin : staff ? t.nav.signedInStaff : t.nav.signedInCustomer}
                        <span className="mt-0.5 block truncate font-mono text-[color:var(--foreground)] sm:hidden">
                          {account.email}
                        </span>
                      </p>
                      <ul className="space-y-0.5">
                        {accountDestinations.map((link) => (
                          <li key={link.href}>{navLink(link.href, link.label, "w-full")}</li>
                        ))}
                        <li className="mt-1 border-t border-[color:var(--border-soft)] pt-1">
                          {/* A separate app: a plain anchor, same tab, like the website's link here. */}
                          <a
                            href={WEBSITE_URL}
                            onClick={close}
                            className={`flex w-full items-center justify-between gap-1.5 ${linkBase} ${linkIdle}`}
                          >
                            {t.nav.mainWebsite}
                            <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5">
                              <path
                                d="M6 3h7v7M13 3L4 12"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </a>
                        </li>
                        <li>
                          <button
                            type="button"
                            onClick={() => {
                              close();
                              account.onSignOut();
                            }}
                            className={`w-full text-left ${linkBase} ${linkIdle}`}
                          >
                            {t.nav.signOut}
                          </button>
                        </li>
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
              <button
                type="button"
                id={`nav-button-${MOBILE_MENU}`}
                aria-expanded={openId === MOBILE_MENU}
                aria-controls={`nav-menu-${MOBILE_MENU}`}
                onClick={() => toggle(MOBILE_MENU)}
                className={`${linkBase} border border-[color:var(--border-soft)] xl:hidden ${
                  openId === MOBILE_MENU ? linkActive : linkIdle
                }`}
              >
                <span className="max-[379px]:sr-only">{t.nav.menu}</span>
                <MenuGlyph />
              </button>
            </>
          ) : null}

          <LanguageSwitch />
          <Link
            href={signedIn ? homeFor(role) : LOGIN_PATH}
            onClick={close}
            className={`flex shrink-0 flex-col items-end text-right ${
              signedIn ? "ml-1 border-l border-[color:var(--border-soft)] pl-3" : ""
            }`}
          >
            <span className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-[color:var(--brand-primary)]">
              TrackFlow
            </span>
            <span className="text-base font-semibold leading-tight text-[color:var(--foreground)] max-[379px]:text-sm">
              {t.nav.backoffice}
            </span>
          </Link>
        </div>
      </nav>

      {signedIn && openId === MOBILE_MENU ? (
        <div
          id={`nav-menu-${MOBILE_MENU}`}
          className="border-t border-[color:var(--border-soft)] px-6 py-4 xl:hidden"
        >
          <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2">
            {staff ? <div>{navLink(DASHBOARD_PATH, t.nav.dashboard)}</div> : null}
            {sections.map((section) => (
              <div key={section.id}>
                <p className="px-3 pb-1 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-[color:var(--brand-primary)]">
                  {section.label}
                </p>
                {sectionPanel(section)}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </header>
  );
}
