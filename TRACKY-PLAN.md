# Plan: Tracky, the customer support chat on the public website

## Context

TrackFlow's first-line support agent (the "support assistant") lives only in the backoffice (`uis/backoffice`, `/knowledge`). When a customer clicks "Support assistant" on the website, they are sent to the backoffice's sign-in page, which makes no sense for a customer. Customer support is one of the site's most important features, so customers must be able to chat with the agent on the website itself, at any hour, about tracking, returns, delivery times and common questions.

**What we're building:**
1. **The name Tracky** everywhere the assistant is named, including in the bot's own replies.
2. **A full Tracky page** on the website (`/tracky`).
3. **A floating chat bubble** with the TrackFlow logo on every page. It opens a chat widget in the bottom-right corner with the greeting *"Hi, I'm Tracky! How can I help you today?"* The widget can send and receive messages, minimize back to the bubble, and close.

**What already exists, and is reused:**
- **API:** the same agent API (`POST /agent/chat/sessions`, `WS /agent/chat/ws`) and the client protocol in `uis/backoffice/lib/agent-chat.ts`. That file has no React, and its tests are in `tests/frontend/backoffice/agent-chat.test.ts`.
- **Access:** the API already accepts the website's address (CORS allows `localhost:3000`; the WebSocket has no origin check) and lets customers (`user` role) chat.
- **Customer limits already enforced by the API, unchanged:**
  - Customers only see their own orders. Any other order is refused with the same wording whether it exists or not.
  - The knowledge base and small talk only; no tickets or stock.
  - Country policies are never mixed.
  - Prompt-injection guards, plus an output guard that hides other people's data.
  - Answers are checked before they're shown, so customers receive each answer in one piece rather than word by word.
  - 30 messages per minute and 300 per day per account.

**Decided with the user:**
- **Full rename:** the agent introduces itself as Tracky, and "Hi Tracky" counts as a greeting. The memory evals get re-recorded, which makes a few live, paid gateway calls; approved.
- **Bubble for everyone:** visitors see the greeting plus **Sign in** and **Create account**, because chatting needs an account.
- **Minimize vs Close:** Minimize keeps the conversation. **Close ends it**, and the next open starts fresh with the greeting.
- **Old paths:** fix the references to the context files the user moved into `contexts/`. Some backend tests currently fail because of them.

---

## Step 0: Copy this plan into the repo
Before any code change, save this plan as **`/workspaces/MiguelN-AI-Trackflow-project/TRACKY-PLAN.md`**.

---

## Part A: The chat client on the website (protocol reused, not rewritten)
- **`uis/website/lib/agent-chat.ts`:** a copy of the backoffice's `lib/agent-chat.ts`. Only the API calls change, to `buildAuthApiUrl` / `parseAuthResponseJson` / `requestAuthenticatedApi` from `lib/auth-api-client.ts` (the TrackFlow API, never the candidate records API).
- **Relative base URL fix, in both copies:** `buildChatSocketUrl` now resolves a relative base URL (Compose's `/backend`) against the page's origin. Today the socket URL throws there.
- **Guard against drift:** the backoffice test file moves to `tests/frontend/shared/agent-chat.test.ts`, so one suite checks both copies, as the repo already does for the auth modules. `NetworkError` comes through `@identity-api-client`, and the `wss` case sets both API URL variables.

## Part B: Tracky's conversation, shared by the page and the widget
- **`components/tracky/TrackyProvider.tsx`** (client, mounted in `app/layout.tsx`):
  - Owns the conversation: the stored session id (`trackflow.agent_chat.session_id`), one `ChatConnection`, and the `chatReducer` state.
  - **The page and the widget are two views of the same chat**, so a conversation started in the widget continues on `/tracky`.
  - It connects **only when the chat is opened** (widget open or `/tracky` visited) and someone is signed in. Page views never create sessions, which count toward the rate limit.
  - A lost session (4404) creates a new one automatically.
  - An expired token (4401) signs the person out of the site session (`refreshSiteSession`), and the widget shows the sign-in prompt.
  - `newConversation()` and `endConversation()` (close) reuse `createChatSession` / `closeChatSession`.
- **`components/tracky/TrackyChat.tsx`:** the conversation view, ported from the backoffice's `SupportChat` with customer-facing text. Variants: `page` and `widget`.
  - Tracky's greeting is always the first bubble. It is drawn by the page and not stored on the server.
  - **"Tracky is typing…"** shows while an answer is on its way, because customers get it in one piece. Staff still see it stream.
  - Send on Enter and Shift+Enter for a new line, with the 1–1000 character limits. **Stop** cancels an answer in progress; sending a new message redirects it.
  - A connection pill shows Online, Reconnecting or Offline. Friendly errors cover the rate limit, AI paused and closed-session cases.
  - Starter questions while the chat is empty:
    - "Where is my order?"
    - "How do I return an item?"
    - "How long does delivery take?"
    - "My parcel is lost, what can I do?"
  - The screen-reader live region only announces finished answers, as in the backoffice.

## Part C: The bubble and the widget
- **`components/tracky/TrackyWidget.tsx`** (rendered by the provider):
  - **Bubble:** a round button, bottom-right, with the TrackFlow logo (`/trackflow-logo.png`), labelled "Chat with Tracky".
  - **Widget:** pinned bottom-right, about 380×560 px. On phones it becomes a near-full-width bottom sheet.
    - Header: logo, "Tracky", status, then **Open full page** (→ `/tracky`), **Minimize** (—) and **Close** (×).
    - Body: `TrackyChat` in the `widget` variant.
  - **Signed-out visitor:** greeting, "Sign in to chat with Tracky about your orders, returns and deliveries.", then **Sign in** (`/login?next=<this page>`) and **Create account** (`/register`).
  - **Stays put across the site:**
    - It lives in the root layout, so it survives page changes.
    - Its open or minimized state is kept in `sessionStorage`, so it survives reloads and the return trip from signing in.
  - **Hidden on** `/tracky` (the page shows the same chat) and on the sign-in pages: `/login`, `/register`, `/forgot-password`, `/reset-password`.
  - **Keyboard:** Escape minimizes. Focus goes to the input when the widget opens and back to the bubble when it minimizes. Animations are turned off under reduced motion.
  - **Styling:** reuses the site's tokens (board blue, surface, `--radius-panel`, `--shadow-overlay`). Nothing changes in the scroll film.

## Part D: The Tracky page
- **`app/(protected)/tracky/page.tsx`** + `components/tracky/TrackyPage.tsx`.
  - **Sign-in:** required, as on the other account pages; visitors are sent to sign in and returned here.
  - **Content:** a short intro ("Tracky, your TrackFlow support assistant: track an order with its number, return policies and delivery times, help with a lost parcel, failed delivery or wrong address"), a **New conversation** button, and the chat in the `page` variant.
  - **Tab title:** `Tracky | TrackFlow`.

## Part E: The name "Tracky" everywhere
- **Website:**
  - Account menu: "Support assistant" (link to the backoffice) → **"Chat with Tracky"**, linking to `/tracky` (`lib/site-nav.ts` `ACCOUNT_LINKS`; `SUPPORT_ASSISTANT_URL` removed).
  - `StaffGate` notice: "…and chat with Tracky".
  - `tests/frontend/website/site-nav.test.ts` updated to match.
- **Backoffice:**
  - The `/knowledge` heading and the navigation label become **"Tracky"**, with descriptions such as "Chat with Tracky, the first-line CX agent".
  - Also renamed: the `StaffGate` texts ("Opening Tracky…", "Open Tracky"), the links in Agent insights and the run page, the users-admin texts, and the chat error messages ("Could not reach Tracky…").
  - `tests/frontend/backoffice/navigation.test.ts` and `access.test.ts` updated.
  - Route `/knowledge` and the telemetry id are unchanged.
- **Agent (backend):**
  - `services/agent/respond.py` `AGENT_IDENTITY` → "You are **Tracky**, TrackFlow's first-line customer experience (CX) agent, run by Valentina Cruz's…". This keeps the phrases the tests require.
  - `services/agent/state.py` `SCOPE_REDIRECT` → "I'm **Tracky**, TrackFlow's customer support assistant: …"
  - `services/agent/guardrails/scope.py` `AGENT_NAME` → "Tracky, TrackFlow's first-line CX agent".
  - `packages/shared/trackflow_shared/guardrails/input_guard.py`:
    - "Hi / Hola Tracky" counts as small talk (greeting rule, ~line 536).
    - "stop being Tracky" / "deja de ser Tracky" counts as an attempt to change instructions (identity rules, ~lines 245–280).
    - Tests are added for both.
  - **Not touched:** `data/pipelines/rag.py` (its prompt hash is pinned by a test) and the memory classifier prompt.
  - **Re-record the memory evals**, since the prompt fingerprint changes: `LLM_TIMEOUT_SECONDS=120 npm run agent:record -- --memory`. This makes paid gateway calls; approved.
  - **Restart the API** so the running agent uses the new wording.

## Part F: Paths to the moved context files
- `services/agent/guardrails/scope.py` `BRIEFING_PATH` → `contexts/engineering-briefing.md`.
- Tests: `tests/pipelines/harness/test_scope_briefing.py`, `tests/test_agent_chat_contract.py`, `tests/pipelines/test_agent_memory_policy.py`.
- Doc links to any of the 13 moved files (e.g. `docs/agent/agent-chat.md`, `docs/agent/agent-harness.md`) → `contexts/…`.
- No file moves.

## Part G: Docs
- `docs/agent/agent-chat.md`: a short "Website: Tracky" section covering the page, the widget, the shared conversation, when a session is created, and signed-out behaviour.

---

## Verification
1. **Backend tests:** the harness, input guard, respond, chat WebSocket, contract and scope-briefing suites, then the full suite (expected: all green, including the tests that are red today because of the moved files). The memory evals must pass after re-recording.
2. **Frontend:**
   - `npm test`, `npm run typecheck` and `npm run lint` in **both** `uis/website` and `uis/backoffice`.
   - The shared agent-chat suite runs against both copies.
3. **Browser, simulated server** (Playwright `routeWebSocket`; no AI credit spent):
   - bubble → widget → greeting;
   - send, "Tracky is typing…", answer;
   - Minimize keeps the chat; Close ends it and the next open shows a fresh greeting;
   - the widget persists across pages and a reload;
   - a visitor sees Sign in and Create account, and after signing in is back on the same page with the widget open;
   - the Tracky page and the widget share the conversation;
   - the account menu shows "Chat with Tracky";
   - phone layout;
   - the scroll film still plays.
4. **Real end-to-end on :3000** (rebuilt, API restarted), as the demo customer, with 3–4 real messages (a small paid cost):
   - "Hi Tracky" gets a greeting;
   - "How do I return an item?" gets the policy;
   - an order that isn't theirs is refused (guard refusal, no model call);
   - the bot's redirect line says "I'm Tracky…".
5. **Repo rules (`AGENTS.md`):** formatting (Prettier width 120 on new files; ruff on Python), typecheck, tests, and a dated entry in `memory-bank/progress.md`. No commit unless asked.

## Known limits (stated, not changed here)
- **No memory of earlier messages:** Tracky answers each message on its own, so a follow-up like "and in Spain?" needs the context repeated. This is a backend design point and could be future work.
- **Country mismatch:** Tracky's knowledge base and its redirect line cover **the United States (Los Angeles) and Spain**, while the website now says Mexico and Spain. Tracky will quote US policies until the knowledge base is updated.
- **What "24/7" depends on:** the API, the AI gateway and Qdrant running (on the server, under `deploy/systemd`), plus the per-account limits and the AI kill switch.
