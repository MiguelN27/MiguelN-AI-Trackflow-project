"use client";

import { usePathname } from "next/navigation";
import { useEffect, type RefObject } from "react";

export function useDetailsDismiss(ref: RefObject<HTMLDetailsElement | null>) {
  const pathname = usePathname();
  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    details.removeAttribute("open");
    function onClick(event: MouseEvent) {
      if (event.target instanceof Node && !details?.contains(event.target)) details?.removeAttribute("open");
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || !details?.open) return;
      details.removeAttribute("open");
      details.querySelector("summary")?.focus();
    }
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pathname, ref]);
}
