"use client";

import { useI18n } from "@/components/i18n/LocaleProvider";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/auth/AuthProvider";

const PROFILE_PATH = "/account/profile";

/**
 * The account strip shown above every session-protected view. It sits below
 * the public site header, which stays free of any session logic.
 */
export function SessionBar() {
  const { t: i18n } = useI18n();
  const pathname = usePathname();
  const { user, signOut } = useSession();

  return (
    <div className="bg-[color:var(--board-deep)] text-white [--focus-ring:#ffffff]">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
        <p className="min-w-0 text-xs text-[#dce6fb]">
          {i18n.auth.signedIn}{user ? " as " : ""}
          {user ? <span className="font-semibold text-white">{user.email}</span> : null}
        </p>

        <div className="flex items-center gap-2">
          <Link
            href={PROFILE_PATH}
            aria-current={pathname === PROFILE_PATH ? "page" : undefined}
            className={`rounded-[var(--radius-control)] px-3 py-1.5 text-xs font-semibold transition-colors ${
              pathname === PROFILE_PATH ? "bg-white text-[color:var(--ink)]" : "text-white hover:bg-white/10"
            }`}
          >
            {i18n.auth.profile}
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="rounded-[var(--radius-control)] border border-white/60 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
          >
            {i18n.auth.signOut}
          </button>
        </div>
      </div>
    </div>
  );
}
