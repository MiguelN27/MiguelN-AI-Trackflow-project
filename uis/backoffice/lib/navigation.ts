import { canOpen, CUSTOMER_HOME, isStaff } from "@/lib/access";
import { en, type Messages } from "@/lib/i18n/messages";
import type { UserRole } from "@/types/auth";

/**
 * Every destination of the backoffice, grouped by the team that uses it.
 *
 * One catalogue feeds both the header menus and the home dashboard's cards, so a module
 * cannot be on one and missing from the other. Who sees a link is not decided here: the
 * single rule is `lib/access.ts` (`canOpen`), the same one `StaffGate` enforces. Staff
 * (admin, manager) see the sections; the "Admin" section needs the admin role; a customer
 * account sees only Tracky (the support assistant) and its account; nobody sees anything before
 * signing in.
 *
 * `tests/frontend/backoffice/navigation.test.ts` fails when a page under
 * `app/(protected)` is in neither this catalogue nor `DETAIL_ROUTES`, so no screen can
 * ship without a way to click to it.
 */

export type NavLink = {
  href: string;
  label: string;
  /** One line for the dashboard card: what the page is for. */
  description: string;
};

export type NavSection = {
  id: string;
  label: string;
  description: string;
  links: readonly NavLink[];
};

export const DASHBOARD_PATH = "/";

type NavigationCopy = Messages["navigation"];
type NavPath = keyof NavigationCopy["links"];
type NavSectionId = keyof NavigationCopy["sections"];

const sectionRoutes: readonly (readonly [NavSectionId, readonly NavPath[]])[] = [
  [
    "operations",
    [
      "/backoffice/inventory/products",
      "/backoffice/inventory/orders",
      "/backoffice/inventory/orders/inbound",
      "/backoffice/inventory/orders/outbound",
      "/suppliers",
      "/operations",
    ],
  ],
  ["incidents", ["/incidents", "/incidents/new", "/incidents/analysis", "/knowledge"]],
  ["commercial", ["/rfp", "/forecast"]],
  ["insights", ["/reporting", "/telemetry-report", "/agent-insights"]],
  ["admin", ["/admin/users"]],
];

function localizedLink(href: NavPath, copy: NavigationCopy): NavLink {
  const [label, description] = copy.links[href];
  return { href, label, description };
}

function navSections(copy: NavigationCopy): NavSection[] {
  return sectionRoutes.map(([id, routes]) => {
    const [label, description] = copy.sections[id];
    return { id, label, description, links: routes.map((href) => localizedLink(href, copy)) };
  });
}

export const NAV_SECTIONS: readonly NavSection[] = navSections(en.navigation);

/** The account menu, on the right of the header. Every signed-in account has it. */
export function accountLinks(copy: NavigationCopy = en.navigation): readonly NavLink[] {
  return [localizedLink("/account/profile", copy), localizedLink("/account/change-password", copy)];
}

export const ACCOUNT_LINKS = accountLinks();

export const DEFAULT_WEBSITE_URL = "http://localhost:3000";

/**
 * The public website's base URL, without a trailing slash; local development's when unset.
 *
 * The website (uis/website) is a separate app on its own origin, so the account menu links
 * to it with a plain anchor. It is not a backoffice route, hence not in `allHrefs`. The
 * website links back the same way (`NEXT_PUBLIC_BACKOFFICE_URL`).
 */
export function websiteUrl(configured: string | undefined): string {
  return (configured?.trim() || DEFAULT_WEBSITE_URL).replace(/\/+$/, "");
}

/**
 * Where the header's company logo and the account menu's "Main website" item lead. The
 * literal `process.env` reference is what Next.js inlines at build time, so the value is
 * fixed when the app is built.
 */
export const WEBSITE_URL = websiteUrl(process.env.NEXT_PUBLIC_WEBSITE_URL);

/**
 * Protected pages reached from inside another page rather than from the menu, each with
 * the page that links to it. The navigation test reads this list.
 */
export const DETAIL_ROUTES: readonly { route: string; reachedFrom: string }[] = [
  { route: "/incidents/[id]", reachedFrom: "/incidents (each row)" },
  { route: "/suppliers/[id]", reachedFrom: "/suppliers (each supplier name)" },
  { route: "/rfp/[id]", reachedFrom: "/rfp (each ticket)" },
  {
    route: "/agent-insights/runs/[id]",
    reachedFrom: "/knowledge (View trace) and /agent-insights",
  },
];

/** The sections a role may see, each holding only the links that role may open. */
export function sectionsFor(role: UserRole | null | undefined, copy: NavigationCopy = en.navigation): NavSection[] {
  if (role == null) {
    return [];
  }
  return navSections(copy).map((section) => ({
    ...section,
    links: section.links.filter((link) => canOpen(role, link.href)),
  })).filter((section) => section.links.length > 0);
}

/** Where the wordmark and a successful sign-in lead: the dashboard for staff. */
export function homeFor(role: UserRole | null | undefined): string {
  return isStaff(role) ? DASHBOARD_PATH : CUSTOMER_HOME;
}

function matches(pathname: string, href: string): boolean {
  if (href === DASHBOARD_PATH) {
    return pathname === DASHBOARD_PATH;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * The href of the one link to mark as current, or null.
 *
 * The longest match wins: `/incidents` is a prefix of `/incidents/new`, and both are
 * menu items, so a plain prefix test would mark two links `aria-current="page"`.
 */
export function activeHref(pathname: string, hrefs: readonly string[]): string | null {
  return hrefs
    .filter((href) => matches(pathname, href))
    .reduce<string | null>(
      (best, href) => (best === null || href.length > best.length ? href : best),
      null,
    );
}

/** Every href in the catalogue, account links and the dashboard included. */
export function allHrefs(): string[] {
  return [
    DASHBOARD_PATH,
    ...NAV_SECTIONS.flatMap((section) => section.links.map((link) => link.href)),
    ...ACCOUNT_LINKS.map((link) => link.href),
  ];
}
