"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { useEffect } from "react";
import { StateMessage } from "@/components/common/StateMessage";

type ErrorPageProps = {
  error: Error & { digest?: string };
  unstable_retry: () => void;
};

/**
 * The fallback for anything that throws while a page renders. It never shows
 * the error itself - the original goes to the console for whoever investigates -
 * and always offers a way forward: retry, or back to a page that works.
 */
export default function ErrorPage({ error, unstable_retry }: ErrorPageProps) {
  const { t } = useI18n();
  const { errors } = t.common;
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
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
  );
}
