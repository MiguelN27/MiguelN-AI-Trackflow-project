"use client";

import { localeFromCookie } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { StateMessage } from "@/components/common/StateMessage";
import { trackUiError } from "@/lib/telemetry-errors";
import "./globals.css";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  unstable_retry: () => void;
};

/**
 * Replaces the root layout when the layout itself throws, so it has to bring
 * its own `<html>`, `<body>` and styles. Same message and exits as `error.tsx`.
 */
const subscribe = () => () => {};
const getCookieLocale = () => localeFromCookie(document.cookie);
const getServerLocale = () => "en" as const;

export default function GlobalError({ error, unstable_retry }: GlobalErrorProps) {
  const locale = useSyncExternalStore(subscribe, getCookieLocale, getServerLocale);
  const { errors } = messages[locale].common;
  useEffect(() => {
    console.error(error);
    trackUiError("render_crash");
  }, [error]);

  return (
    <html lang={locale}>
      <body className="min-h-screen bg-[color:var(--background)] text-[color:var(--foreground)]">
        <title>{errors.errorTitle}</title>
        <main className="mx-auto flex w-full max-w-xl flex-col px-6 py-24">
          <StateMessage tone="error">
            <p className="font-semibold">{errors.unexpected}</p>
            <p className="mt-1">{errors.retryHelp}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => unstable_retry()}
                className="inline-flex min-h-10 items-center rounded-xl border border-red-300 bg-[color:var(--surface)] px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
              >
                {errors.tryAgain}
              </button>
              <Link href="/" className="text-sm font-semibold text-[color:var(--brand-primary)] hover:underline">
                {errors.goHome}
              </Link>
            </div>
          </StateMessage>
        </main>
      </body>
    </html>
  );
}
