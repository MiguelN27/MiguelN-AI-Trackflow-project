"use client";

import Link from "next/link";
import { AccountItems, AccountMenu, MENU_ITEM_CLASS } from "@/components/common/AccountMenu";
import { ContactLink } from "@/components/common/ContactLink";
import { Icon } from "@/components/common/Icon";
import { useSiteSession } from "@/hooks/useSiteSession";
import { navItems, type NavItem } from "@/lib/site-nav";
import { useI18n } from "@/components/i18n/LocaleProvider";

const BAR_LINK = "rounded-[var(--radius-control)] px-3 py-2 text-sm font-semibold text-white hover:bg-white/10";
const BAR_SIGN_IN =
  "mx-1 rounded-[var(--radius-control)] border border-white/60 px-3 py-1.5 text-sm font-semibold text-white hover:border-white hover:bg-white/10";

function BarItem({ item }: { item: NavItem }) {
  switch (item.kind) {
    case "account":
      return <AccountMenu name={item.label} />;
    case "contact":
      return <ContactLink className={BAR_LINK}>{item.label}</ContactLink>;
    case "external":
      return (
        <a href={item.href} className={BAR_LINK}>
          {item.label}
        </a>
      );
    case "sign-in":
      return (
        <Link href={item.href} className={BAR_SIGN_IN}>
          {item.label}
        </Link>
      );
    default:
      return (
        <Link href={item.href} className={BAR_LINK}>
          {item.label}
        </Link>
      );
  }
}

function MenuItem({ item }: { item: NavItem }) {
  switch (item.kind) {
    case "account":
      return (
        <div className="mt-1 border-t border-[color:var(--hairline)] pt-1">
          <p className="flex items-center gap-2 px-3 pb-1 pt-2 text-xs font-semibold text-[color:var(--ink-muted)]">
            <Icon name="user" className="h-3.5 w-3.5" />
            <span className="truncate">{item.label}</span>
          </p>
          <AccountItems />
        </div>
      );
    case "contact":
      return <ContactLink className={MENU_ITEM_CLASS}>{item.label}</ContactLink>;
    case "external":
      return (
        <a href={item.href} className={MENU_ITEM_CLASS}>
          {item.label}
        </a>
      );
    default:
      return (
        <Link href={item.href} className={MENU_ITEM_CLASS}>
          {item.label}
        </Link>
      );
  }
}

/**
 * The header's links for whoever is signed in (see `navItems`): a row on wider screens,
 * a list inside the phone menu.
 */
export function NavLinks({ variant }: { variant: "bar" | "menu" }) {
  const { t } = useI18n();
  const items = navItems(useSiteSession(), t.nav);

  if (variant === "bar") {
    return (
      <>
        {items.map((item) => (
          <BarItem key={item.kind === "account" ? item.kind : item.href} item={item} />
        ))}
      </>
    );
  }

  return (
    <ul className="grid">
      {items.map((item) => (
        <li key={item.kind === "account" ? item.kind : item.href}>
          <MenuItem item={item} />
        </li>
      ))}
    </ul>
  );
}
