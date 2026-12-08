"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import {
  getServerSiteSession,
  getSiteSession,
  refreshSiteSession,
  subscribeSiteSession,
  type SiteSession,
} from "@/lib/site-session";

/**
 * Who is signed in, re-checked after every navigation: signing in and the account pages'
 * "Log out" both move to another page, so the header follows without any extra wiring.
 * Repeated checks for the same token cost no request.
 */
export function useSiteSession(): SiteSession {
  const pathname = usePathname();
  const session = useSyncExternalStore(subscribeSiteSession, getSiteSession, getServerSiteSession);

  useEffect(() => {
    void refreshSiteSession();
  }, [pathname]);

  return session;
}
