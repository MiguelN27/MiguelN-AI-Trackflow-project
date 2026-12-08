/**
 * The public site's header follows who is signed in (`lib/site-nav.ts`,
 * `lib/site-session.ts`, `lib/access.ts`):
 *
 * - nobody: Home · Contact · Sign in
 * - a customer: Home · Contact · [their name]
 * - staff (admin, manager): Home · Candidates · Contact · Backoffice · [their name]
 *
 * The session is read from the stored token and confirmed once per token with
 * `GET /auth/me`, mocked here so no test reaches a real API.
 */
import { isStaff, STAFF_ROLES } from "@/lib/access";
import { NetworkError, UnauthorizedError } from "@/lib/auth-api-client";
import { clearToken, readToken, storeToken } from "@/lib/auth-storage";
import { accountName, BACKOFFICE_URL, navItems, ACCOUNT_LINKS } from "@/lib/site-nav";
import {
  getSiteSession,
  refreshSiteSession,
  resetSiteSession,
  signOutSite,
  subscribeSiteSession,
  type SiteSession,
} from "@/lib/site-session";
import { fetchCurrentUser } from "@/services/auth-service";
import type { AuthenticatedUser, UserRole } from "@/types/auth";

import { installBrowser, removeBrowser } from "../shared/support/browser";

jest.mock("@/services/auth-service", () => {
  const storage = jest.requireActual("@/lib/auth-storage");
  return { fetchCurrentUser: jest.fn(), logout: () => storage.clearToken() };
});

const fetchMock = fetchCurrentUser as jest.MockedFunction<typeof fetchCurrentUser>;

function person(role: UserRole, name: string | null = "Ana Whitfield"): AuthenticatedUser {
  return {
    email: "ana@trackflow.com",
    role,
    profile: name === null ? null : { id: "p-1", name, phone: null, address: null },
  };
}

const labels = (session: SiteSession) => navItems(session).map((item) => item.label);

describe("isStaff", () => {
  it("counts admins and managers as staff, and nobody else", () => {
    expect(STAFF_ROLES).toEqual(["admin", "manager"]);
    expect(isStaff("admin")).toBe(true);
    expect(isStaff("manager")).toBe(true);
    expect(isStaff("user")).toBe(false);
    expect(isStaff(null)).toBe(false);
    expect(isStaff(undefined)).toBe(false);
  });
});

describe("navItems", () => {
  it("offers Sign in, and nothing staff-only, to a visitor", () => {
    expect(labels({ status: "anonymous" })).toEqual(["Home", "Contact", "Sign in"]);
  });

  it("draws neither Sign in nor staff links before the session is known", () => {
    expect(labels({ status: "unknown" })).toEqual(["Home", "Contact"]);
  });

  it("gives a customer their account menu instead of Sign in, and no staff links", () => {
    expect(labels({ status: "signed-in", user: person("user") })).toEqual(["Home", "Contact", "Ana Whitfield"]);
  });

  it.each<UserRole>(["admin", "manager"])("adds Candidates and Backoffice for a %s", (role) => {
    const items = navItems({ status: "signed-in", user: person(role) });

    expect(items.map((item) => item.label)).toEqual(["Home", "Candidates", "Contact", "Backoffice", "Ana Whitfield"]);
    expect(items.find((item) => item.label === "Candidates")).toMatchObject({ href: "/candidates" });
    expect(items.find((item) => item.label === "Backoffice")).toMatchObject({ href: `${BACKOFFICE_URL}/` });
  });

  it("keeps Sign in hidden, and shows no staff links, when the role could not be read", () => {
    expect(labels({ status: "signed-in", user: null })).toEqual(["Home", "Contact", "My account"]);
  });

  it("never lists the old Staff backoffice link", () => {
    const sessions: SiteSession[] = [
      { status: "unknown" },
      { status: "anonymous" },
      { status: "signed-in", user: person("user") },
      { status: "signed-in", user: person("admin") },
    ];
    for (const session of sessions) {
      expect(labels(session)).not.toContain("Staff backoffice");
    }
  });
});

describe("the account menu", () => {
  it("is named after the profile, else the email", () => {
    expect(accountName(person("user", "Sofía Ramos"))).toBe("Sofía Ramos");
    expect(accountName(person("user", null))).toBe("ana@trackflow.com");
    expect(accountName(null)).toBe("My account");
  });

  it("leads to the profile and to Tracky, on the website itself", () => {
    expect(ACCOUNT_LINKS.map((link) => [link.label, link.href])).toEqual([
      ["My account", "/account/profile"],
      ["Chat with Tracky", "/tracky"],
    ]);
    expect(ACCOUNT_LINKS.some((link) => link.href.startsWith(BACKOFFICE_URL))).toBe(false);
  });
});

describe("site session", () => {
  beforeEach(() => {
    installBrowser();
    resetSiteSession();
    fetchMock.mockReset();
  });

  afterEach(() => {
    clearToken();
    removeBrowser();
  });

  it("is anonymous without a token, and asks the API nothing", async () => {
    await refreshSiteSession();

    expect(getSiteSession()).toEqual({ status: "anonymous" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("confirms a token once, however often it is checked", async () => {
    storeToken("token-a");
    fetchMock.mockResolvedValue(person("manager"));

    await Promise.all([refreshSiteSession(), refreshSiteSession()]);
    await refreshSiteSession();

    expect(getSiteSession()).toEqual({ status: "signed-in", user: person("manager") });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("checks again when the token changes", async () => {
    storeToken("token-a");
    fetchMock.mockResolvedValueOnce(person("user"));
    await refreshSiteSession();

    storeToken("token-b");
    fetchMock.mockResolvedValueOnce(person("admin"));
    await refreshSiteSession();

    expect(getSiteSession()).toEqual({ status: "signed-in", user: person("admin") });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("turns a refused token into a visitor", async () => {
    storeToken("expired");
    fetchMock.mockImplementation(async () => {
      clearToken(); // what the API client does on a 401
      throw new UnauthorizedError();
    });

    await refreshSiteSession();

    expect(getSiteSession()).toEqual({ status: "anonymous" });
  });

  it("stays signed in with an unknown role when the API is down, and asks again next time", async () => {
    storeToken("token-a");
    fetchMock.mockRejectedValueOnce(new NetworkError(new TypeError("Failed to fetch")));
    await refreshSiteSession();

    expect(getSiteSession()).toEqual({ status: "signed-in", user: null });

    fetchMock.mockResolvedValueOnce(person("user"));
    await refreshSiteSession();

    expect(getSiteSession()).toEqual({ status: "signed-in", user: person("user") });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("signs out at once: token gone, every subscriber told", async () => {
    storeToken("token-a");
    fetchMock.mockResolvedValue(person("admin"));
    await refreshSiteSession();
    const listener = jest.fn();
    const unsubscribe = subscribeSiteSession(listener);

    signOutSite();

    expect(readToken()).toBeNull();
    expect(getSiteSession()).toEqual({ status: "anonymous" });
    expect(listener).toHaveBeenCalled();
    unsubscribe();
  });
});
