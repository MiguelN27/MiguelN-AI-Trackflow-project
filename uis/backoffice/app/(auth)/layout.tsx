import type { ReactNode } from "react";
import { BackofficeNavShell } from "@/components/common/BackofficeNavShell";

/**
 * The public screens. They carry the same header bar as the rest of the backoffice, with
 * the company logo (back to the public website) and the wordmark only: no backoffice
 * destination is listed until a staff member has signed in.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <BackofficeNavShell />
      {children}
    </>
  );
}
