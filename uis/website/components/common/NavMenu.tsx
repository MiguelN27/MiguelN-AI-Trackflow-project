"use client";

import { useRef, type ReactNode } from "react";
import { Icon } from "@/components/common/Icon";
import { useDetailsDismiss } from "@/hooks/useDetailsDismiss";
import { useI18n } from "@/components/i18n/LocaleProvider";

/**
 * The header's links on a phone. A native disclosure, so it opens without
 * JavaScript; once hydrated it also closes after a navigation, on Escape and
 * on a tap outside.
 */
export function NavMenu({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDetailsElement>(null);
  useDetailsDismiss(ref);

  return (
    <details ref={ref} className="group relative sm:hidden">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-[var(--radius-control)] border border-white/60 px-3 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
        <Icon name="menu" className="h-4 w-4 group-open:hidden" />
        <Icon name="cross" className="hidden h-4 w-4 group-open:block" />
        {t.nav.menu}
      </summary>
      <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 [--focus-ring:var(--brand-primary)] rounded-[var(--radius-panel)] border border-[color:var(--hairline)] bg-[color:var(--surface)] p-2 shadow-[var(--shadow-overlay)]">
        {children}
      </div>
    </details>
  );
}
