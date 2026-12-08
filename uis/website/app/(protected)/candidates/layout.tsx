import type { ReactNode } from "react";
import { StaffGate } from "@/components/auth/StaffGate";

/** The candidate tracker (list and detail) is for TrackFlow staff only. */
export default function CandidatesLayout({ children }: { children: ReactNode }) {
  return <StaffGate>{children}</StaffGate>;
}
