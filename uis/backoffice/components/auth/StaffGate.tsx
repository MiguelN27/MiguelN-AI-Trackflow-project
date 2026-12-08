"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { useSession } from "@/components/auth/AuthProvider";
import { StateMessage } from "@/components/common/StateMessage";
import { CUSTOMER_HOME, canOpen, isStaff } from "@/lib/access";
import { DASHBOARD_PATH } from "@/lib/navigation";

/**
 * Inside the session guard: an account sees only the pages `lib/access.ts` allows it. A
 * customer (self-registered, `user` role) keeps its account and Tracky, the support assistant; the
 * "Admin" pages need the admin role. On any other page the account gets a notice instead
 * of the page, so no screen it may not use is painted and none of its requests is made.
 *
 * The dashboard is the one exception for a customer: it is where every sign-in lands, so
 * instead of a refusal the customer is taken straight to Tracky.
 */
export function StaffGate({ children }: { children: ReactNode }) {
  const { t: i18n } = useI18n();
  const { user } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const sendCustomerHome = user != null && !isStaff(user.role) && pathname === DASHBOARD_PATH;

  useEffect(() => {
    if (sendCustomerHome) {
      router.replace(CUSTOMER_HOME);
    }
  }, [router, sendCustomerHome]);

  if (!user || canOpen(user.role, pathname)) {
    return <>{children}</>;
  }

  if (sendCustomerHome) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-col px-6 py-24">
        <StateMessage tone="info">{i18n.auth.openingTracky}</StateMessage>
      </main>
    );
  }

  if (isStaff(user.role)) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-col px-6 py-24">
        <StateMessage tone="info">
          <p className="font-semibold">{i18n.auth.adminArea}</p>
          <p className="mt-1">{i18n.auth.askAdmin}</p>
          <div className="mt-4">
            <Link
              href={DASHBOARD_PATH}
              className="text-sm font-semibold text-[color:var(--brand-primary)] hover:underline"
            >
              {i18n.auth.backDashboard}
            </Link>
          </div>
        </StateMessage>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col px-6 py-24">
      <StateMessage tone="info">
        <p className="font-semibold">{i18n.auth.staffArea}</p>
        <p className="mt-1">
          {i18n.auth.customerSupport}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Link
            href={CUSTOMER_HOME}
            className="text-sm font-semibold text-[color:var(--brand-primary)] hover:underline"
          >
            {i18n.auth.openTracky}
          </Link>
          <Link
            href="/account/profile"
            className="text-sm font-semibold text-[color:var(--brand-primary)] hover:underline"
          >
            {i18n.auth.yourProfile}
          </Link>
        </div>
      </StateMessage>
    </main>
  );
}
