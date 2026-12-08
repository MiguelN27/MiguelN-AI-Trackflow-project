"use client";

import type { ReactNode } from "react";
import { useSiteSession } from "@/hooks/useSiteSession";
import { isStaff } from "@/lib/access";

/** Shows its children only to signed-in staff, on pages anyone can open. */
export function StaffOnly({ children }: { children: ReactNode }) {
  const session = useSiteSession();

  return session.status === "signed-in" && isStaff(session.user?.role) ? <>{children}</> : null;
}
