"use client";

import { localeFromCookie } from "@/lib/i18n/config";
import { messages } from "@/lib/i18n/messages";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { StateMessage } from "@/components/common/StateMessage";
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
  }, [error]);

  return (
    <html lang={locale}>
      <body className="min-h-full bg-[color:var(--background)] text-[color:var(--foreground)]">
        <title>{errors.errorTitle}</title>
        <main className="mx-auto flex w-full max-w-xl flex-col px-6 py-24">
          <StateMessage tone="error">
            <p className="font-semibold">{errors.unexpected}</p>
            <p className="mt-1">{errors.retryHelp}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => unstable_retry()}
                className="btn-danger"
              >
                {errors.tryAgain}
              </button>
              <Link href="/" className="text-link text-sm">
                {errors.goHome}
              </Link>
            </div>
          </StateMessage>
        </main>
      </body>
    </html>
  );
}
