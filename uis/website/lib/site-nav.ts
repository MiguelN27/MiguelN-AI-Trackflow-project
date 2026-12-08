import { isStaff } from "@/lib/access";
import { LOGIN_PATH } from "@/lib/auth-storage";
import type { SiteSession } from "@/lib/site-session";
import { TRACKY_PATH } from "@/lib/tracky";
import type { AuthenticatedUser } from "@/types/auth";
import { en, type Messages } from "@/lib/i18n/messages";

/**
 * The internal backoffice is a separate app (uis/backoffice, port 3001 locally) on its own
 * address, so it keeps its own sign-in: a link there opens its sign-in page when needed.
 */
export const BACKOFFICE_URL = (process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim() || "http://localhost:3001").replace(
  /\/+$/,
  "",
);

export const ACCOUNT_PATH = "/account/profile";

export type NavItem =
  | { kind: "link"; href: string; label: string }
  | { kind: "contact"; href: string; label: string }
  | { kind: "external"; href: string; label: string }
  | { kind: "sign-in"; href: string; label: string }
  | { kind: "account"; label: string };

/** The account menu's destinations; "Log out" follows them as a button. */
export function accountLinks(copy: Messages["nav"] = en.nav) {
  return [
    { href: ACCOUNT_PATH, label: copy.account },
    { href: TRACKY_PATH, label: copy.chat },
  ] as const;
}

export const ACCOUNT_LINKS = accountLinks();

/** The name on the account menu: the profile name, else the email. */
export function accountName(user: AuthenticatedUser | null, copy: Messages["nav"] = en.nav): string {
  return user?.profile?.name?.trim() || user?.email || copy.account;
}

/**
 * The header's links, in order, for whoever is signed in.
 *
 * - Nobody: Home · Contact · Sign in
 * - Customer: Home · Contact · [name]
 * - Staff: Home · Candidates · Contact · Backoffice · [name]
 *
 * While the session is still `unknown`, neither Sign in nor any staff link is listed, so a
 * signed-in person never sees "Sign in" flash before their menu appears.
 */
export function navItems(session: SiteSession, copy: Messages["nav"] = en.nav): NavItem[] {
  const staff = session.status === "signed-in" && isStaff(session.user?.role);
  const items: NavItem[] = [{ kind: "link", href: "/", label: copy.home }];

  if (staff) {
    items.push({ kind: "link", href: "/candidates", label: copy.candidates });
  }
  items.push({ kind: "contact", href: "/#contact", label: copy.contact });
  if (staff) {
    items.push({ kind: "external", href: `${BACKOFFICE_URL}/`, label: copy.backoffice });
  }
  if (session.status === "anonymous") {
    items.push({ kind: "sign-in", href: LOGIN_PATH, label: copy.signIn });
  }
  if (session.status === "signed-in") {
    items.push({ kind: "account", label: accountName(session.user, copy) });
  }

  return items;
}
