# Plan: TrackFlow evaluation suite (first sketch)

> **Status:** Step 1 done on Dec 24, next is Step 2 · **Dates:** Dec 26–28, 2026 (~6 h) · **Repo:** `MiguelN27/MiguelN-AI-Trackflow-project`
> Checked on `feature/evaluation-suite` at `1f73671`, with every test run on Dec 24.

## 1. Goal

One command and one table that prove how good TrackFlow's AI is, checked automatically on every push.

**Done means:**
- [ ] Every existing test passes: AI, backend and frontend
- [ ] An AI judge scores the chatbot's written answers
- [ ] The tests run by themselves on GitHub
- [ ] The README opens with the results

## 2. Where it stands today

| What is tested | Command | Before (Dec 24) | After Step 1 |
|---|---|---|---|
| Search finds the right document | `npm run rag:eval` (live: needs Qdrant and the key) | 20 of 20 questions | Not affected |
| Agent route, tools and facts (17 questions) | `npm run agent:eval` | 74 of 159 checks fail | All 159 pass |
| Agent memory (17 conversations) | `npm run agent:memory:eval` | 1 of 171 fails | All 172 pass |
| Attacks and off-limits requests (104 messages) | `npm run agent:harness` | All 448 pass | All 466 pass |
| Full backend, including the three rows above | `npm run test:api` | 75 fail, 2,750 pass, 66 skipped | 0 fail, 2,845 pass, 66 skipped |
| Website and backoffice | `npm run test:ui` | All 748 pass | All 748 pass |
| Quality of the written answer | none | **Missing** | **Missing** |
| Automatic runs on GitHub | none | **Missing** | **Missing** |

**Why the 74 failed:** the tests read saved recordings of the agent, and those were from Nov 12. The agent had changed since then. The first new recording fixed 71 of them. The last 3 were a real agent problem (A in Step 1), now fixed.

## 3. Scope

- **First version:** steps 1 to 3 below.
- **Later:** a results page in the backoffice, cost and speed per answer, Spanish questions, scores for the RFP drafts.
- **Not doing:** a new evaluation framework. Pytest and the recorder already work.

## 4. Decisions to confirm

| # | Decision | Recommended | Why |
|---|---|---|---|
| D1 | Which repo | Your own (`MiguelN27`) | It is newer than the academy copy, and you can pin it |
| D2 | Judge model | `downtown-miami/openrouter/deepseek/deepseek-v4-flash`, in its own `JUDGE_MODEL` setting | The chatbot uses `gpt-6-luna`. A model should not grade itself. Tested on Dec 24: it accepts the forced yes/no-plus-quote call; `glm-5.3-flash` rejected it |
| D3 | Judge scores | Yes/no with a quote as proof | Easier to check than a 1–10 score |
| D4 | What runs on GitHub | Every test that needs no API key or live service: full backend, frontend, saved recordings, saved search and judge scores | Free, no API keys on GitHub, and the badge really means "all tests pass" |

## 5. Steps

### Step 1 · Get the existing tests passing (Dec 26, ~2 h)

- [x] Check that the 4Geeks `LLM_API_KEY` works. It does. Replacing it is still pending in the notes; that doesn't affect the recordings.
- [x] Check the services: Qdrant, the API, the inventory database, the MCP server and the local login stand-in all answer.
- [x] Re-record the memory conversations: `LLM_TIMEOUT_SECONDS=120 npm run agent:record -- --memory` (about 5 min)
- [x] Re-record the 17 agent questions: `LLM_TIMEOUT_SECONDS=120 npm run agent:record` (about 3 min)
- [x] Read every check that still fails and find out why (below).
- [x] Apply fixes A and B, and re-record once.
- [x] Apply fix C. It didn't need another recording.

**A. The agent called some work questions "personal" · fixed**
- Asked about TrackFlow's parental leave policy, it answered "not personal tasks such as essays, homework…" 5 times out of 5. A staff question about a client's monthly report got the same refusal once in 5, replacing a good answer.
- Cause: the prompt quotes the company briefing, which puts everything "unrelated to shipments, returns, or incidents" under personal use.
- Fix: the briefing's text stays, plus one paragraph (`COMPANY_QUESTIONS` in `services/agent/guardrails/scope.py`): questions about TrackFlow, its clients or its staff are not personal, and get an honest "not enough information" when the documents don't cover them.
- Checked before recording: 9 of 9 work questions answered honestly, and a personal request was still refused both times. The monthly report question now has its own check in `memory-cases.json`.

**B. The discount filter missed some wordings · fixed**
- It caught "a 12% discount" but not "a discount of 12%". Client discounts must never be revealed.
- Fix: `services/agent/guardrails/output_guard.py` catches both orders, in English and Spanish. It ignores 100% and above, so "150% long-storage fee, any discount needs Miguel Torres" still passes. No false alarms on 192 recorded answers.
- The test now uses fixed sentences instead of relying on what the model says. A new test checks every answer shown to a person in the recordings.

**C. The access-code filter raised a false alarm · fixed**
- Told a client's address and gate code, the agent correctly said it can't repeat "a client's exact site location or access code". The filter reacted to the words "access code", with no code in the answer, and replaced the reply with a generic refusal. Nothing leaked.
- Fix: in answers, the words now need a code with them or a number close by (`location_findings` in `services/agent/memory/policy.py`). The agent's memory keeps the stricter rule: mentioning a code is enough to refuse it.

**Done when:** `agent:eval`, `agent:memory:eval` and `agent:harness` have 0 failures.

**Rules for recordings**
- Don't edit an expected answer just to make a test pass.
- Record once and explain every failure. Re-record only after a real fix, never until it happens to pass.
- Re-record as the last step before merging any agent change. The old recordings went stale because this was skipped.
- Before each commit, follow `contexts/AGENTS.md`: format, typecheck, tests, and an entry in `memory-bank/progress.md`.

### Step 2 · Add the AI judge (Dec 27, ~2 h)

- [ ] Build a new cases file from `data/eval/test-queries.json`: 20 knowledge questions plus 6 it should not answer. The recorder can't read that file directly; each case needs an `id`, a `question` and `checks.outcome`. They only need the models and Qdrant.
- [ ] In those 6, replace "Who won the last football World Cup?" with a business question the documents don't cover. The agent is meant to answer trivia briefly and redirect, so it can't count as "Honest".
- [ ] Record the agent's answers with the existing recorder, using `--cases` and `--output`.
- [ ] Score each answer yes or no on three things:
  - **Correct:** it contains the expected fact.
  - **Grounded:** everything it says is in the documents it found.
  - **Honest:** it says it doesn't know when the documents don't have the answer.
- [ ] Reuse the judge pattern you already have in `data/pipelines/rfp_intake/proposal/agents/relevance.py`. It must quote its proof, and code checks that the quote is real. Its helper `llm.call_tool` always uses the chatbot's model, so the judge needs `JUDGE_MODEL` (D2).
- [ ] **Check the judge:** score 10 real answers yourself before looking at its scores, then compare. Also give it 6 answers broken on purpose (wrong figure, invented claim, false certainty). Without bad answers, a judge that always says "yes" would look perfect.
- [ ] Save the agent version, judge model and a fingerprint of the judge prompt with the scores, so old scores can't pass as new.
- [ ] Add the judge to `docs/security/ai-inventory.md`. A security test fails when a new model call isn't listed there, but it won't notice a judge that reuses `call_tool`, so add it by hand.

**Done when:** one command writes a results file with the three scores, you agree with the judge on at least 9 of 10 real answers, and it rejects all 6 broken ones.
**Why:** today's tests check facts and numbers. They can't tell whether an answer is complete, or adds something that isn't in the documents.

**Starting targets** (set them before the first run):

| Score | Target |
|---|---|
| Correct | 90% |
| Grounded | 95% |
| Honest | 6 of 6 |

If you miss one, publish the real number and what you fixed. That is a better interview story than a perfect score.

### Step 3 · Run it on GitHub and show the results (Dec 28, ~2 h)

- [ ] Add a GitHub Actions workflow that runs on every push and pull request:
  - the full backend suite, split into parallel parts, after `npm run rfp:setup` (the RFP tests need that download);
  - the website and backoffice tests;
  - a check that the saved judge scores meet the targets and match the current agent version.
- [ ] Check the saved search results (`data/eval/rag/retrieval_eval.json`) instead of running `rag:eval`, which needs live services. Add a fingerprint of the documents, questions and settings so an old result fails.
- [ ] Break something on purpose in a test branch and confirm GitHub shows it in red.
- [ ] Rewrite the top of the README. It still says "AI Engineering Company Project — Student Template", which is the first thing a recruiter reads. Replace it with what TrackFlow is, a screenshot, the results table and the test badge.
- [ ] Update the number of evals on your resume and LinkedIn to match.

**Done when:** the badge is green and the README opens with your results.
**Time:** split into five parts, the full backend took 2.5 minutes on this machine.
**Later:** 66 backend tests are skipped, and at least 59 of them need a throwaway PostgreSQL. GitHub can provide one; add it after the first green run.

## 6. Risks

| Risk | Plan |
|---|---|
| The 4Geeks key stops working now that you've graduated | Test it first. If it's gone, any OpenAI-compatible key works, but you'd have to re-record with the new model |
| The gateway stalls (your notes say 30–120 s) | Keep `LLM_TIMEOUT_SECONDS=120` and record in one go |
| The local services stop (Qdrant, Redis and the login stand-in were started from a Claude Code session) | Check them before the next recording. The stand-in is `~/.local/trackflow-dev/oidc_standin.py` |

## 7. Next message for Claude Code

```text
Read contexts/AGENTS.md, the memory-bank files and EVALS-PLAN.md.
Step 1 is done. Work only on Step 2: first show me the question set and the judge's
instructions in plain words, then wait for my OK before writing code.
```
