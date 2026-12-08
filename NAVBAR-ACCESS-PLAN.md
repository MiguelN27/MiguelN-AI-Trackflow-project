# Plan: A navbar that depends on who is signed in (public website)

## Context

The public site's navbar (`uis/website`) shows the same links to everyone: Home · Candidates · Contact · Sign in · Staff backoffice.
- **Candidates** is an internal tool, but visitors and customers can see it.
- **Sign in** stays visible after signing in.
- **Staff backoffice** is shown to everyone.

The goal is a navbar that matches who is signed in:
- Candidates and the backoffice are visible to staff only.
- Sign in is visible only when nobody is signed in.
- A signed-in person gets an account menu with their name.

**Roles** (same rule as the backoffice, `uis/backoffice/lib/access.ts`): **staff** = `admin`, `manager`; **customer** = `user` (anyone who self-registered).

**Decided with the user:**
- **Signed in:** a dropdown with the person's name, containing **My account** (profile page), **Support assistant** (the AI assistant) and **Log out**.
- **"Backoffice" link:** opens the backoffice, which asks the person to sign in there. It runs on its own address (port 3001 here, its own subdomain in production), so it cannot see the website's sign-in. No token is passed in the URL.
- **After sign-in** (when no specific page was requested): staff land on **Candidates**, customers on **Home**.

---

## Step 0: Copy this plan into the repo

Before any code change, save this plan unchanged as **`/workspaces/MiguelN-AI-Trackflow-project/NAVBAR-ACCESS-PLAN.md`**.

---

## What each person will see

| Who | Navbar (desktop, left to right) |
|---|---|
| Nobody signed in | Home · Contact · **Sign in** |
| Customer | Home · Contact · **[Name ▾]** |
| Staff (admin, manager) | Home · **Candidates** · Contact · **Backoffice** · **[Name ▾]** |

- **[Name ▾]** shows the profile name, or the email if there is no name. It opens:
  - **My account** → `/account/profile`
  - **Support assistant** → `{BACKOFFICE_URL}/knowledge`. Customers are allowed there. If they are not signed in on the backoffice, it asks them to sign in and then returns them to the assistant.
  - **Log out** → clears the session and goes to Home, where **Sign in** comes back.
- **Backoffice** → `{BACKOFFICE_URL}/`.
- **Staff backoffice** is removed for everyone.
- **Phone menu:** the same links. The account options appear as a small group under the person's name, not as a second dropdown.
- **While the page is checking the session** (a split second after load), neither Sign in nor the staff links are drawn. A signed-in person never sees "Sign in" flash, and a visitor sees it appear right away.

Candidates is also hidden in two other places:
- **Home page scroll film:** the "Visit candidate tracker" button shows only for staff. "Talk to our team" stays for everyone.
- **`/candidates` and `/candidates/[id]`:** opening them directly as a customer shows a notice ("This page is for TrackFlow staff", with links to Home and My account). No candidate data is requested.

---

## Implementation

### 1. Who is signed in, readable on every page (new)
- **`uis/website/lib/access.ts`**: `STAFF_ROLES = ["admin", "manager"]` and `isStaff(role)`, mirroring the backoffice's `lib/access.ts`.
- **`uis/website/lib/site-session.ts`** (client store). It is not the existing `AuthProvider`, which only exists inside `app/(protected)` and redirects to login.
  - **Reads:** the token with `readToken()` (`lib/auth-storage.ts`). No token → `anonymous`.
  - **Confirms:** the role and name with `fetchCurrentUser()` (`services/auth-service.ts`), once per token. Repeated reads reuse the answer.
  - **Expired or refused token:** `requestAuthenticatedApi` already clears it, so the state becomes `anonymous`.
  - **API down:** the state is `signed-in` with an unknown role. Sign in stays hidden and no staff links appear.
  - **Exposes:** `useSiteSession()` (via `useSyncExternalStore`; the server's view is `unknown`) and `signOutSite()`, which calls the existing `logout()`.
  - **Stays current by:**
    - re-checking on every route change (signing in navigates away from `/login`; the existing Log out on the account pages navigates to `/login`);
    - re-checking on the browser `storage` event (sign-in or sign-out in another tab);
    - updating at once on `signOutSite()`.
  - **Unchanged:** `lib/auth-storage.ts` and `services/auth-service.ts`, which are shared and tested against the backoffice's copies.
- **`uis/website/lib/site-nav.ts`** (pure function, easy to test): `navItems(session)` returns the ordered links for each case in the table above. `BACKOFFICE_URL` moves here from `TrackFlowNav.tsx`.

### 2. The navbar
- **`components/common/TrackFlowNav.tsx`**: the logo stays server-rendered. The links come from a new client component, `components/common/NavLinks.tsx`, which renders `navItems(useSiteSession())` both in the desktop row and inside the existing phone `NavMenu`. The existing link classes are reused, and Contact still uses `ContactLink`.
- **`components/common/AccountMenu.tsx`** (new): the name dropdown.
  - **Mechanism:** a native `<details>`, the same pattern and panel styling as `NavMenu` (surface, hairline, `--shadow-overlay`). It closes on an outside click, on Escape and after a navigation.
  - **Trigger:** `user` icon + name + caret.
  - **Long names:** shortened with an ellipsis.
- **`components/common/Icon.tsx`**: add a `chevron` path for the caret. The icon set has none today.

### 3. Candidates for staff only
- **`components/auth/StaffGate.tsx`** (new): inside the protected session, it shows its children only to staff; customers get the notice described above. It is modelled on `uis/backoffice/components/auth/StaffGate.tsx`.
- **`app/(protected)/candidates/layout.tsx`** (new): wraps both candidates routes in `StaffGate`.
- **`components/corporate/journey/Journey.tsx`**: the secondary "Visit candidate tracker" action is wrapped in a small client `StaffOnly`. The board-fit measurements taken earlier already include that button, so the film still fits for staff.

### 4. Where people land after signing in
- **`components/auth/LoginPage.tsx`**: a requested `?next=` page still wins. Otherwise it asks `fetchCurrentUser()` once: staff go to `/candidates`, everyone else to `/` (also `/` if that check fails). The subtitle changes from "Sign in to reach the talent pipeline…" to "Sign in to your TrackFlow account."
- **`components/auth/RegisterPage.tsx`**: new accounts are always customers, so it sends them to `/`.
- **`lib/auth-storage.ts`**: `DEFAULT_AUTHENTICATED_PATH` becomes `"/"`, the same value as the backoffice's copy. Its comment is updated.

---

## Verification

1. **Unit tests:** new `tests/frontend/website/site-nav.test.ts` covers:
   - `navItems` for unknown, anonymous, customer, admin, manager, and signed in with an unknown role;
   - `isStaff`;
   - the session store: a 401 leads to anonymous, and one `/auth/me` call per token.

   Then run `npm test`, `npm run typecheck` and `npm run lint` in `uis/website`.
2. **Browser (Playwright, dev server on a spare port):** `/auth/me` is answered by a mocked route with each role, so no real accounts are needed and nothing is written to the database.
   - Navbar on desktop and phone for each state.
   - The dropdown's three links.
   - Log out brings Sign in back.
   - The film's candidate button only for staff.
   - `/candidates` shows the notice to a customer.
   - The scroll film still plays (`data-film="on"`).
3. **Real sign-in:** one with a real staff account, if the demo credentials are available. It should land on Candidates and show the Backoffice link; the Backoffice link opens the backoffice sign-in.
4. **Ship to :3000:** rebuild the website (`next build`) and restart it on port 3000, so the user can try it.
5. **Repo rules (`AGENTS.md`):** format with Prettier (width 120), typecheck, tests, and add a dated entry to `memory-bank/progress.md`. No commit unless asked.
