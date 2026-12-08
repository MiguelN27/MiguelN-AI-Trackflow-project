"use client";

import { usePathname } from "next/navigation";
import { useEffect, type RefObject } from "react";

/**
 * Closes a native `<details>` disclosure after a navigation, on Escape (returning focus
 * to its summary), on a click outside it, and on a click on a link inside it.
 */
export function useDetailsDismiss(ref: RefObject<HTMLDetailsElement | null>): void {
  const pathname = usePathname();

  useEffect(() => {
    ref.current?.removeAttribute("open");
  }, [pathname, ref]);

  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    const close = (event: Event) => {
      if (!details.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        details.removeAttribute("open");
        details.querySelector("summary")?.focus();
        return;
      }
      const target = event.target as Node;
      if (!details.contains(target) || (target instanceof Element && target.closest("a"))) {
        details.removeAttribute("open");
      }
    };
    document.addEventListener("keydown", close);
    document.addEventListener("click", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("click", close);
    };
  }, [ref]);
}
