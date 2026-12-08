"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";

const CONTACT_ID = "contact";

/**
 * The header's Contact link. On the home page it glides down to the contact
 * section (a plain jump under reduced motion); from any other page it is an
 * ordinary link to `/#contact`. Without JavaScript the link still works.
 */
export function ContactLink({ className, children }: { className?: string; children: ReactNode }) {
  const pathname = usePathname();

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== "/" || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(CONTACT_ID);
    if (!target) return;
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (window.location.hash !== `#${CONTACT_ID}`) window.history.pushState(null, "", `#${CONTACT_ID}`);
  };

  return (
    <Link href={`/#${CONTACT_ID}`} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
