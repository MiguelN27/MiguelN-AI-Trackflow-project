"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, type MouseEvent } from "react";
import { Icon } from "@/components/common/Icon";
import { useDetailsDismiss } from "@/hooks/useDetailsDismiss";
import { signOutSite } from "@/lib/site-session";
import { accountLinks } from "@/lib/site-nav";
import { useI18n } from "@/components/i18n/LocaleProvider";

export const MENU_ITEM_CLASS =
  "block w-full rounded-[var(--radius-control)] px-3 py-2.5 text-left text-sm font-semibold text-[color:var(--ink)] hover:bg-[color:var(--surface-sunk)]";

/**
 * Signs out from the header: the session ends at once, any open menu closes, and a
 * signed-out person on another page is taken Home, where "Sign in" is back.
 */
export function useHeaderSignOut() {
  const router = useRouter();
  const pathname = usePathname();

  return (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.closest("details")?.removeAttribute("open");
    signOutSite();
    if (pathname !== "/") {
      router.replace("/");
    }
  };
}

/** The account options, shared by the dropdown and the phone menu. */
export function AccountItems() {
  const { t } = useI18n();
  const signOut = useHeaderSignOut();

  return (
    <ul className="grid">
      {accountLinks(t.nav).map((link) => (
        <li key={link.href}>
          <Link href={link.href} className={MENU_ITEM_CLASS}>
            {link.label}
          </Link>
        </li>
      ))}
      <li className="mt-1 border-t border-[color:var(--hairline)] pt-1">
        <button type="button" onClick={signOut} className={MENU_ITEM_CLASS}>
          {t.nav.signOut}
        </button>
      </li>
    </ul>
  );
}

/**
 * The signed-in person's menu in the header: their name, opening My account, Chat with
 * Tracky and Log out. A native disclosure, like the phone menu.
 */
export function AccountMenu({ name }: { name: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useDetailsDismiss(ref);

  return (
    <details ref={ref} className="group relative ml-1">
      <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-[var(--radius-control)] border border-white/60 px-3 py-1.5 text-sm font-semibold text-white hover:border-white hover:bg-white/10 [&::-webkit-details-marker]:hidden">
        <Icon name="user" className="h-4 w-4" />
        <span className="sr-only">Account menu for </span>
        <span className="max-w-[11rem] truncate">{name}</span>
        <Icon name="chevron-down" className="h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 [--focus-ring:var(--brand-primary)] rounded-[var(--radius-panel)] border border-[color:var(--hairline)] bg-[color:var(--surface)] p-2 shadow-[var(--shadow-overlay)]">
        <AccountItems />
      </div>
    </details>
  );
}
