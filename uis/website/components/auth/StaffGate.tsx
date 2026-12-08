"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSession } from "@/components/auth/AuthProvider";
import { StateMessage } from "@/components/common/StateMessage";
import { isStaff } from "@/lib/access";
import { ACCOUNT_PATH } from "@/lib/site-nav";

/**
 * Inside the session guard: the candidate tracker is for TrackFlow staff (admins and
 * managers). A customer account gets a notice instead of the page, so none of its
 * requests is made and no candidate data is painted.
 */
export function StaffGate({ children }: { children: ReactNode }) {
  const { t: i18n } = useI18n();
  const { user } = useSession();

  if (user && isStaff(user.role)) {
    return <>{children}</>;
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col px-6 py-24">
      <StateMessage tone="info">
        <p className="font-semibold">{i18n.auth.staffPage}</p>
        <p className="mt-1">{i18n.auth.customerProfile}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Link href="/" className="text-link text-sm">
            {i18n.auth.backHome}
          </Link>
          <Link href={ACCOUNT_PATH} className="text-link text-sm">
            {i18n.auth.myAccount}
          </Link>
        </div>
      </StateMessage>
    </main>
  );
}
