# Plan: English / Spanish switch for the website and the backoffice

## Context
TrackFlow serves Mexico and Spain, but both apps are English only: every string is hard-coded and `<html lang="en">` is fixed. The developer wants a language option in the top navbar, next to "Sign in", that switches the **whole** page (text, menus, buttons, messages) between English and Spanish, in **both** the public website (`uis/website`) and the backoffice (`uis/backoffice`). **English is the default.**

**What the inventory found:**
- **Size:** about 350 distinct strings in the website and about 1,040 in the backoffice. No i18n library is installed in either app.
- **Server-rendered text:** the website's home page copy is rendered on the server (`CorporatePage`, `Journey`, `stations.ts`).
- **Copy outside components:** much of it lives in `lib/*.ts`, in label maps and sentence builders (`rfp.ts`, `incident.ts`, `navigation.ts`, `friendly-error.ts`, `auth.ts`, ...). English plurals and word order are built in code.
- **Formats:** dates and numbers are hard-coded to `en-US` or `en-GB`, or to the browser's locale.
- **Tests:** about 170 Jest assertions check English copy. Shared tests run against **both** apps' copies of the auth, error and chat modules.

**Decided with the developer:**
- **Server text too.** Known API messages (e.g. "Incorrect email or password") are shown in Spanish, and **Tracky's fixed replies** get Spanish versions (refusals, the "I'm Tracky…" intro, notices). This re-records the memory evals again, a few paid AI calls. Tracky's own generated answers already follow the language the customer writes in.
- **Form of address: "tú"** ("Inicia sesión", "Escribe tu mensaje").
- **Switch: a globe dropdown** (globe icon + "EN"/"ES", opening a small menu with *English* and *Español*).

**Not translated (it's data, not interface):** what people typed or the system stored. That covers incident descriptions, candidate records, RFP documents and AI drafts, product and supplier names, notes, user names, telemetry identifiers, and server-generated analysis labels. Server-built English sentences that are not error messages also stay as they are. For example, operations alert labels and CSV-analysis rule labels stay English. Where the server sends a **code** (statuses, categories, chat error codes, roles, diagnosis ids), the page shows its own translation.

---

## Step 0: Copy this plan into the repo
Before any code change, save this plan as **`/workspaces/MiguelN-AI-Trackflow-project/LANGUAGE-SWITCH-PLAN.md`**.

## Part A: Foundations (the same in both apps, one copy each, as the repo already does for auth)
Read the bundled Next docs first, as `uis/*/AGENTS.md` requires: `cookies.md`, `generate-metadata`, `internationalization.md`.
- **Where the choice is stored: a cookie, `trackflow.locale`** (`en` | `es`, 1 year, `path=/`, `SameSite=Lax`).
  - The root layout reads it with `await cookies()` (`lib/i18n/server.ts` `getLocale()`).
  - The server therefore renders the right language from the first byte: no English flash, a correct `<html lang>`, and the right tab title.
  - Trade-off: reading a cookie in the root layout makes every route **dynamic** (rendered per request instead of prebuilt). That's fine for these apps.
  - On localhost the cookie is shared between `:3000` and `:3001`, so switching in one app switches the other. Separate domains in production keep separate choices.
- **`lib/i18n/config.ts`:** `LOCALES`, `DEFAULT_LOCALE = "en"`, `LOCALE_COOKIE`, `isLocale()`. The Intl locale is `en-US`/`en-GB` (today's behaviour) or `es-ES`.
- **Dictionaries `lib/i18n/messages/en/*.ts` and `es/*.ts`,** one file per area (common, nav, home, auth, account, tracky, errors, plus each backoffice module).
  - Plain typed objects: `type Messages = Widen<typeof en>`, so `es` must have exactly the same keys and TypeScript flags anything missing.
  - Plurals, numbers and word order are **functions** inside the dictionary, e.g. `totalCandidates: (n) => …`, `approvalLine: (owner, …) => …`. Spanish grammar is written there, never glued together from English pieces.
- **`lib/i18n/format.ts`:** `formatNumber`, `formatDate`, `formatDateTime`, `formatCurrency`, `formatPercent`, all taking the locale. They replace every hard-coded `en-US`/`en-GB`/browser-default call and the `toFixed` decimals the inventory listed.
- **`components/i18n/LocaleProvider.tsx`** (client): mounted in the root layout around everything (the website already has `TrackyProvider` there; the backoffice gets its first root provider).
  - `useI18n()` returns `{ locale, t, format, setLocale }`. `t` is the typed dictionary (`t.nav.signIn`), so a missing key is a compile error.
  - `setLocale(next)` writes the cookie and updates client text at once. It sets `document.documentElement.lang` and calls `router.refresh()` so server-rendered parts re-render too.
  - What the person has typed, and Tracky's conversation, are kept.
- **Server components** (home page, `TrackFlowNav`, `not-found`, `incidents/new/page.tsx`) call `getMessages()`.
  - Static `metadata` exports become `generateMetadata` (root layouts and the auth and Tracky pages).
  - `global-error.tsx` (outside the layout) reads the cookie in the browser.
- **`lib/*.ts` modules with copy** take the messages as a parameter that **defaults to English**, e.g. `validateLoginForm(values, m = en.auth.validation)` and `describeError(error, fallback, copy, t = en)`. Components pass `t`. Existing tests keep passing unchanged, and the shared tests keep both app copies in step.
- **`components/common/LanguageSwitch.tsx`, the globe dropdown:**
  - a native `<details>` like the existing menus, closed by the website's `useDetailsDismiss` (an equivalent in the backoffice);
  - the summary shows a globe icon and "EN"/"ES", with the accessible name "Language: English";
  - the items are *English* and *Español*, the current one marked `aria-current`, each labelled in its own language with `lang`.
  - A `globe` icon is added to both `Icon.tsx` sets.

## Part B: The website (`uis/website`)
- **Switch placement:**
  - **Desktop:** in `TrackFlowNav`, right after the nav links, so it sits next to **Sign in** (or next to the account menu once signed in). It is a separate client component, so it's visible even while the session is still unknown.
  - **Phones:** next to the **Menu** button in the header, so it stays one tap away.
- **Translated, area by area:**
  - nav and header (`site-nav.ts` labels, `NavMenu`, `AccountMenu`, `SessionBar`);
  - home page (`CorporatePage`, footer, callback form);
  - the scroll film's six slides (`stations.ts` keeps anchors, weights and figures, and its words move to `home.journey` in the dictionaries);
  - auth pages, `lib/auth.ts` validation, `friendly-error.ts`;
  - account pages, including role names ("Cliente", "Gerente", "Administrador");
  - candidates (list, detail, modal, `candidate.ts`);
  - Tracky: greeting "¡Hola, soy Tracky! ¿En qué puedo ayudarte hoy?", starter questions, typing, connection states, screen-reader text;
  - error and 404 pages, metadata.
- **The scroll film, which must not change its effect or style:**
  - Spanish copy is written as concisely as the English so every board still fits.
  - `ParcelJourney` is keyed by locale, so a switch re-runs its existing `boardsFit()` measurement. The effect code itself is unchanged.
  - The rail gets a `data-route-rail` attribute, and `TrackyWidget` finds it by that instead of by its (now translated) aria-label.
- **API messages in Spanish:** `lib/i18n/api-messages.ts` maps the identity API's known English sentences, exact or as patterns, to Spanish. `describeError` uses it when Spanish is active; an unknown message is shown as received.

## Part C: The backoffice (`uis/backoffice`)
- **Switch placement:** in `BackofficeNavShell`'s right-hand cluster, outside the signed-in condition.
  - When signed out (the sign-in page), it sits beside the wordmark, right above the **Sign in** card.
  - When signed in, it sits beside the account and Menu buttons.
  - On very narrow screens it shows the globe alone.
- **Translated module by module:** shell and navigation (`navigation.ts`: sections, labels, descriptions), dashboard, auth/account/admin, incidents, CSV analysis, suppliers, inventory, operations alerts and banner, weekly reporting, forecast, RFP intake and tickets (the largest: `rfp.ts` label maps and sentence builders), agent insights, telemetry report, and Tracky (`/knowledge`).
- **Code fixes the translation needs:**
  - `stockLevel()` returns a code (`out` | `low` | `healthy`), not the English label it's styled by.
  - Supplier countries get a display map, since `USA`/`Spain` are API values.
  - `humanize()` in agent insights becomes a label map with a readable fallback.
  - The duplicate branch-name maps share one dictionary entry.
- **API messages:** the same `api-messages.ts` covers the backoffice API's known English errors (auth, users, profiles, incidents, suppliers, inventory, RFP).

## Part D: Tracky's fixed replies in Spanish (backend)
- **The language travels with each message:**
  - Chat frames `user_message` and `interrupt_requested` get an optional `language` (`"en"` default, or `"es"`) in `services/agent/chat/models.py`. Old clients keep working.
  - `POST /agent/query` gets the same optional field.
  - Both apps' `agent-chat.ts` send the page's locale, so switching languages mid-conversation is respected from the next message.
- **`Session` (`services/agent/guardrails/session.py`):** gains `language`, which reaches the state through `session_state`.
- **`services/agent/state.py`:** keeps the English constants (existing names and tests) and adds the Spanish versions of every fixed text:
  - redirect, refusals, order not authorized, unreadable, policy-country notices, output withheld, no information, ticket/stock fallbacks, memory questions;
  - a `fixed_text(name, language)` helper, used in `nodes.py` wherever a fixed text is chosen.
  - The hub's failure text gets a Spanish version too.
- **Chat error codes:** the page shows its own translation for the server's `error.code` (`rate_limited`, `ai_paused`, closed session, …). This means keeping `code` in the reducer state.
- **Graph fingerprint:** the Spanish texts change it, so the memory evals are **re-recorded**: `LLM_TIMEOUT_SECONDS=120 npm run agent:record -- --memory`, paid.
- **Tests:**
  - the Spanish redirect/refusal/order texts are chosen when `language="es"`, and English stays the default;
  - the contract tests accept the new optional field;
  - `test_tracky_name.py` covers "Soy Tracky…".

## Part E: Tests and docs
- **Existing Jest tests stay green** thanks to the English defaults. New tests:
  - `tests/frontend/shared/i18n.test.ts`: per app, the two dictionaries have the same keys, no empty Spanish strings, and plural functions work for 0/1/n. The modules both apps share (auth validation, errors, chat copy, API messages) give **identical Spanish** in both apps.
  - Spanish cases for validation, `describeError`, the chat errors, `site-nav`, `tracky.ts` and the `rfp`/`reporting`/`operations` builders.
  - An **API-message coverage test:** it reads the `detail="…"` strings in `services/**/router.py` and checks each has a Spanish entry, so a new backend message can't go untranslated unnoticed.
- **Docs:**
  - a short `docs/i18n.md`: how to add a string, the cookie, formats, what is not translated;
  - the `language` field in `docs/agent/agent-chat.md`;
  - a dated `memory-bank/progress.md` entry.

## Verification
1. **Static checks:** `npm test`, `npm run typecheck` and `npm run lint` in both apps. Prettier at width 120 on new files only. Then the backend suite (`ruff`, pytest) and the memory evals after re-recording.
2. **Browser checks with Playwright on rebuilt `:3000` and `:3001`, with the real API and demo accounts:**
   - The switch sits next to Sign in (desktop and phone) on both apps. Choosing Español translates the page at once, without a reload.
   - `<html lang="es">` and the tab title follow, and the choice survives a reload and a visit to the other app.
   - **English-leftover scan:** in Spanish, on every website route and every backoffice route (as admin and as customer), no visible text equals an English dictionary string that has a different Spanish one.
   - **Scroll film:** in Spanish it still plays at the 11 viewports used before (`data-film="on"`), and switching while on the film re-measures correctly.
   - Switching back to English restores everything.
3. **Real Tracky in Spanish** (2–3 paid messages):
   - the greeting and chips are in Spanish;
   - "¿Cómo devuelvo un artículo?" gets a Spanish answer;
   - another customer's tracking number gets the Spanish refusal (no AI call);
   - "Hola Tracky" gets the Spanish intro "Soy Tracky…".
4. **Formats:** dates, numbers and currency switch to Spanish conventions (e.g. `1.234,5`, `8 dic 2026`) on the backoffice reporting, forecast, inventory and RFP pages.

## Known limits (stated, not changed)
- **Stored data stays in its original language,** and so do server-built labels that are not error messages: alert labels, CSV-analysis rule labels, forecast diagnosis text without a code, and the knowledge base documents Tracky quotes. Tracky answers in Spanish, but its sources are English documents.
- **Earlier Tracky messages** stay in the language they were written in.
- **No language in the URL:** a shared link opens in the reader's own choice. Search engines see the default English.
