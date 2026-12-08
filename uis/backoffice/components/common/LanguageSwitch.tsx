"use client";

import { useRef } from "react";
import { Icon } from "@/components/common/Icon";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { useDetailsDismiss } from "@/hooks/useDetailsDismiss";
import { LOCALES } from "@/lib/i18n/config";

const names = { en: "English", es: "Español" };

export function LanguageSwitch() {
  const { locale, t, setLocale } = useI18n();
  const details = useRef<HTMLDetailsElement>(null);
  useDetailsDismiss(details);

  return (
    <details ref={details} className="relative shrink-0">
      <summary
        aria-label={t.common.languageLabel(names[locale])}
        className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 [&::-webkit-details-marker]:hidden"
      >
        <Icon name="globe" />
        <span className="hidden min-[380px]:inline">{locale.toUpperCase()}</span>
      </summary>
      <ul className="absolute right-0 top-full z-50 mt-2 min-w-32 rounded-xl border border-[color:var(--border-soft)] bg-[color:var(--surface)] p-1 text-slate-900 shadow-lg">
        {LOCALES.map((next) => (
          <li key={next}>
            <button
              type="button"
              lang={next}
              aria-current={next === locale ? "true" : undefined}
              onClick={() => {
                details.current?.removeAttribute("open");
                details.current?.querySelector("summary")?.focus();
                if (next !== locale) setLocale(next);
              }}
              className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 aria-current:bg-slate-100 aria-current:font-semibold"
            >
              {names[next]}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
