import { UnauthorizedError } from "@/lib/auth-api-client";
import { readToken, TOKEN_STORAGE_KEY } from "@/lib/auth-storage";
import { fetchCurrentUser, logout } from "@/services/auth-service";
import type { AuthenticatedUser } from "@/types/auth";

/**
 * Who is signed in, for the parts of the public site every visitor sees: the header and
 * the home page. Unlike `AuthProvider` (only under `app/(protected)`), it never redirects:
 * a visitor with no token is simply `anonymous`.
 *
 * - `unknown`: not checked yet (the server render, and the first moment after load).
 * - `signed-in` with `user: null`: a token is stored but the API could not be reached, so
 *   the role is unknown; the token may still be good.
 */
export type SiteSession =
  { status: "unknown" } | { status: "anonymous" } | { status: "signed-in"; user: AuthenticatedUser | null };

const UNKNOWN: SiteSession = { status: "unknown" };
const ANONYMOUS: SiteSession = { status: "anonymous" };

let snapshot: SiteSession = UNKNOWN;
/** The token the current `signed-in` snapshot was confirmed for. */
let confirmedToken: string | null = null;
let pending: { token: string; promise: Promise<void> } | null = null;
const listeners = new Set<() => void>();

function publish(next: SiteSession): void {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

export function getSiteSession(): SiteSession {
  return snapshot;
}

/** What the server renders: it cannot see `localStorage`. */
export function getServerSiteSession(): SiteSession {
  return UNKNOWN;
}

/** Another tab signed in or out. */
function onStorage(event: StorageEvent): void {
  if (event.key === null || event.key === TOKEN_STORAGE_KEY) {
    void refreshSiteSession();
  }
}

export function subscribeSiteSession(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

/**
 * Brings the session in line with the stored token. The API is asked only when the token
 * changed since it was last confirmed, and one request serves every caller.
 */
export function refreshSiteSession(): Promise<void> {
  const token = readToken();

  if (!token) {
    confirmedToken = null;
    pending = null;
    if (snapshot.status !== "anonymous") {
      publish(ANONYMOUS);
    }
    return Promise.resolve();
  }

  if (token === confirmedToken && snapshot.status === "signed-in") {
    return Promise.resolve();
  }

  if (pending?.token === token) {
    return pending.promise;
  }

  const promise = fetchCurrentUser()
    .then(
      (user) => {
        if (readToken() !== token) {
          return;
        }
        confirmedToken = token;
        publish({ status: "signed-in", user });
      },
      (error: unknown) => {
        // A refused token has already been cleared by the API client.
        if (error instanceof UnauthorizedError || !readToken()) {
          confirmedToken = null;
          publish(ANONYMOUS);
          return;
        }
        if (readToken() !== token) {
          return;
        }
        // The API is unreachable: keep the person signed in with an unknown role, and
        // ask again on the next check rather than caching the failure.
        publish({ status: "signed-in", user: null });
      },
    )
    .finally(() => {
      if (pending?.token === token) {
        pending = null;
      }
    });

  pending = { token, promise };
  return promise;
}

/** Signs out from anywhere on the site and tells every subscriber at once. */
export function signOutSite(): void {
  logout();
  confirmedToken = null;
  pending = null;
  publish(ANONYMOUS);
}

/** Test helper: back to the state of a fresh page load. */
export function resetSiteSession(): void {
  snapshot = UNKNOWN;
  confirmedToken = null;
  pending = null;
}
