# Plan: Contact link in the navbar + new copy for the home-page scroll film

## Context

The public home page (`uis/website`, route `/`) opens with the "parcel journey" scroll film. Its text was written for an internal audience: "Unified Inventory API", "Carrier Intelligence", "Where complexity lives". Future customers, who are often not technical, need to read what TrackFlow does for their online store. There is also no quick way from the navbar to the contact form ("Share your details").

**Goal:**
1. Add a **Contact** link to the navbar that scrolls to the contact section.
2. Replace **only the text** on the six slides of the scroll film, using facts from `./contexts` written in plain language.

**Hard rules from the user:**
- Do not change the scroll effect, the styles, the drawn world, or the split-flap tile animation.
- Change the information only.

**Decisions already made with the user:**
- Countries: **Mexico + Spain**. Warehouses in Monterrey and Zaragoza. Carriers: Estafeta, FedEx and DHL in Mexico; MRW, SEUR, DHL and 2 local carriers in Spain, so 8 in total. Policy facts that only name Los Angeles (USD prices, the LA express zone) are left out or written without the city.
- "Last mile" and "Returns" keep their place in the scroll, but their text is rewritten in plain language.
- Headline: **"From click to doorstep, / logistics made easy."**

---

## Step 0: Copy this plan into the repo

Before any code change, save this plan unchanged as **`/workspaces/MiguelN-AI-Trackflow-project/HOME-PAGE-UPDATE-PLAN.md`**, in the project root.

---

## Part 1: Contact link in the navbar

| File | Change |
|---|---|
| `uis/website/components/common/ContactLink.tsx` (new, `"use client"`) | **On `/`:** prevent the default jump, scroll smoothly to `#contact` (an instant jump if the visitor prefers reduced motion), and set the URL hash to `#contact`. **On any other page:** a normal `<Link href="/#contact">`. |
| `uis/website/components/common/TrackFlowNav.tsx` | Add **Contact** to `LINKS`. Order: Home · Candidates · **Contact** · Sign in · Staff backoffice. Use `ContactLink` both in the desktop row and in the phone `NavMenu`. The menu already closes after a link is tapped. The nav stays a server component. |
| `uis/website/components/corporate/journey/ParcelJourney.tsx` | One condition (line ~95). After the film layout switches on, the page height changes, so it already re-scrolls to a hash target that is inside the film. Widen this to a target anywhere on the page, so arriving at `/#contact` from another page lands on the form. The scroll logic itself is untouched. |

- The existing `scroll-mt-[var(--nav-h)]` on `#contact` keeps the form clear of the sticky header.
- Do **not** add a global `scroll-behavior: smooth`. The film calls `scrollTo({behavior: "auto"})` for keyboard focus, and that call would start animating.

---

## Part 2: New slide copy (data only)

**Main file:** `uis/website/components/corporate/journey/stations.ts`
- Every word on the slides lives here: `INTRO`, `SERVICES[4]`, `FINALE`, `ACTIONS`, `SERVICES_HEADING`.
- `BAND_WEIGHTS`, the slide count (6) and the slide order stay the same, so the film's timing does not change.

**Small markup reuse:** `uis/website/components/corporate/journey/Journey.tsx`
- Move the Start slide's tile-list panel (a `dl` of rows, each with tiles and a label) into a `ListPanel` component.
- Use it on Start, Our services and Why TrackFlow.
- Add an optional `list?: BoardRow[]` to `Service` so a service slide can use that panel instead of the big-figure panel.
- This needs no new CSS, because it reuses the existing classes `panel`, `rows`, `row`, `rowLabel` and `tiles`.

**Unchanged:** all CSS, `world.ts`, `route.ts`, `JourneyWorld.tsx`. The drawn MTY/ZAZ signs and the 8 carrier bays already match the new copy.

### The six slides

| # | Rail label | Title | Text (plain language) | Right-hand panel (flip tiles) |
|---|---|---|---|---|
| 1 | Start | **From click to doorstep,** *logistics made easy* | "We store your products, pack every order, deliver it to your customers' doors and take care of returns, across Mexico and Spain. Today, TrackFlow Tech is unifying fragmented systems so operations can scale with real-time visibility, automation, and smarter decisions." | List: `2009` Serving online stores since · `130` People on our team · `3` Services, one partner |
| 2 | Our services | **Our services** | "Everything your online store needs after a sale, from one partner: warehouse management to store and pack your orders, last-mile delivery to your customers' doors, and reverse logistics to handle returns." | List: `IN` Storage & packing · `OUT` Last-mile delivery · `BACK` Returns |
| 3 | Our coverage | **Our coverage** | "We operate in Mexico and Spain from two warehouses, in Monterrey and Zaragoza. Eight delivery partners, including Estafeta, FedEx, DHL, MRW and SEUR, carry your parcels, so each order travels with the carrier that suits it best." | Figure, term "Our network": `2` countries · `2` warehouses · `8` carriers |
| 4 | Last mile | **Delivered to their door** | "For every parcel we pick the right carrier by destination, weight and urgency. Standard delivery takes 3 to 5 business days and express 24 to 48 hours on selected routes, and your customers get help in Spanish and English." | Figure, term "Delivery times": `3-5` business days, standard · `1-2` days, express |
| 5 | Returns | **Returns without the headache** | "Your customers request a return in your store and, if it fits your rules, we create the return label automatically. Back at our warehouse, every item is checked and sorted: ready to sell again, to recondition, or to discard." | Figure, term "Return window": `30` days from delivery (or your own rule) |
| 6 | Why TrackFlow | **Why TrackFlow** | "Online brands have trusted us since 2009. One partner runs your storage, delivery and returns. You pay only for the space you use, and we commit to on-time delivery, with compensation if we fall short." | List: `90%` On-time deliveries, committed monthly · `30` Days of free storage for new products · `24/7` Answers on tracking and returns. The motto "Faster routes, smarter deliveries" stays under the list. |

### Other text changes in the same file
- **Buttons on Start and Why TrackFlow:** "See transformation goals" → **"Talk to our team"** (still goes to `#contact`). "Visit candidate tracker" stays.
- **Section heading for screen readers:** "Core systems prioritized by TrackFlow Tech" → "What we do for your online store".
- **Anchors renamed to match the new topics** (only the rail links use them):
  - `journey-warehouses` → `journey-our-services`
  - `journey-carriers` → `journey-coverage`
  - `journey-arrival` → `journey-why`
  - `home`, `journey-last-mile` and `journey-returns` keep their names.
- Update the comment at the top of `stations.ts` to describe the new slide order.

### Where each fact comes from (`./contexts`)
| Fact | Source file |
|---|---|
| 2009, 130 people, Mexico + Spain, Monterrey + Zaragoza, 8 carriers and their names | `context.md` |
| Carrier chosen by destination, weight and urgency | `trackflow-carrier-coverage.en.md` |
| 3–5 business days standard; 24–48 h express on selected routes; 90% on-time commitment with compensation | `trackflow-sla-delivery.en.md` |
| Automatic return labels; 30-day window; sorted into resell, recondition or dispose | `trackflow-returns-policy.en.md` |
| Pay by space used (m³); first 30 days of storage free | `trackflow-storage-pricing.en.md` |
| 24/7 support agent for tracking and returns | `AI-integration-secure-practices.md` |
| Bilingual support (Spanish and English) | `context.md` |

### Copy limits (keep the film running)
`ParcelJourney.boardsFit()` switches the page back to the still images if any slide's text is too tall for its board, so length is a hard limit:
- Text per slide: about 30–42 words, the same as today.
- Tiles per figure panel: at most 7. Tiles per list row: at most 5.
- If a slide does not fit at a viewport where it fits today, **shorten the text; do not change the CSS**.

---

## Verification

1. **Checks:** in `uis/website`, run `npm run lint`, `npm run typecheck` and `npm test`.
2. **Run the site:** `npm run dev` in `uis/website`, no Docker needed (see the devcontainer-run-stack memory). Drive it with the Playwright Chromium already in `~/.cache`.
3. **Film still runs:** before and after the change, read `data-film` on the journey root at 1440×900, 1280×720, 1024×768, 390×844 and 360×740. Every viewport that shows `on` today must still show `on`.
4. **Screenshots:** take one of each of the 6 slides at desktop and phone sizes. Check that the tiles flip, the rail labels read Start · Our services · Our coverage · Last mile · Returns · Why TrackFlow, and nothing overflows its panel.
5. **Contact link:**
   - On `/`, clicking Contact scrolls smoothly to "Share your details".
   - From `/candidates`, Contact goes to `/` and lands on the form.
   - In the phone menu, the link closes the menu and scrolls.
   - With reduced motion on, it jumps instead of scrolling.
6. **Before any commit** (repo `AGENTS.md`): format, typecheck, tests, and add a dated entry to `memory-bank/progress.md`. Commit only when the user asks.
