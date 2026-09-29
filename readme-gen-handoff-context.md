# Smart README Generator — Project Context (Handoff Doc)

Paste this into a new chat to continue where we left off. It covers: the
product, what's actually built, key decisions made (and why), and the open
discussion — developer workspace features — that this handoff is for.

---

## 1. What this project is

A **self-verifying README generator**: given a public GitHub repo URL, it
infers the project's features from the code, verifies each claim against
actual source evidence, and writes a README using only what survives
verification. Built as a resume/portfolio project to genuinely demonstrate
Agentic AI / LangGraph skills — not just list them.

**Core differentiator, stated precisely:** most AI README tools generate
confidently-worded docs with no check on accuracy. This one splits
generation and verification into separate agent calls, so a claim only
reaches the final README if a second agent, working only from cited
evidence, confirms it holds up.

**One-line pitch (accurate as of today, don't oversell past this):**
"A tool that infers a project's features from its code and verifies each
claim against the source before writing documentation."

## 2. Who's building this

- Sritiz, 2nd-year B.Tech (Instrumentation & Control, CS minor), NIT
  Jalandhar, targeting SDE roles at top-tier companies.
- Comfortable in MERN + FastAPI (real internship/work experience). Chose
  **Node.js/Express over FastAPI for this project** specifically because
  it's his stronger language — so effort goes into learning agentic AI
  concepts, not fighting an unfamiliar framework at the same time.
- Explicitly wants to avoid pure vibecoding — prefers understanding the
  code, not just running it. (Note: preference did shift mid-project
  toward "give me complete, heavily-commented files" over line-by-line
  guided building, due to token-cost tradeoffs — both are fine, just know
  the current preference if picking this back up elsewhere.)
- 4-week timeline target for the core MVP.

## 3. Architecture (as actually built)

```
GitHub URL
  → fetch file tree (GitHub REST API, one recursive call)
  → filter to relevant files (pure heuristics, no AI — skip binaries,
    lockfiles, node_modules, etc.; always keep package.json/requirements.txt)
  → cache check (Redis, keyed by the GitHub tree's own sha — changes iff
    any file content changes, so it's a correctness-preserving cache key)
  → per-file summarization (Gemini Flash — cheap/fast, many small calls,
    concurrency-limited to 5 at a time)
  → synthesis into a structured "repo map" (Gemini Pro, ONE call — grouped
    file summaries → overview + tech stack + per-module purpose)
  → LangGraph retry loop:
        Researcher (infers features, cites evidence files)
          → Critic (verifies each claim against the ACTUAL evidence for
             just the cited files; conservative by design — ambiguous
             evidence = rejected, not benefit-of-the-doubt)
          → if unresolved rejections AND iterations remain (max 2) →
             loop back to Researcher WITH the rejection reasons as context
          → else → proceed
  → Writer (Gemini Pro) turns ONLY verified claims into final README markdown
  → Mermaid diagram (rule-based template from repo map modules — no AI
    call needed here, it's already structured data by this point)
  → cache the full response, return to frontend
```

### Folder structure (Node/Express backend)

```
backend/src/
  main.js, config.js
  routes/
    generate.js   — the orchestrator; ONE endpoint (POST /generate) runs
                    the whole pipeline above end to end
    health.js
  services/
    githubClient.js   — all GitHub API calls (parse URL, get branch,
                         fetch tree + sha, fetch raw file content)
    fileFilter.js      — pure logic, no AI
    cache.js           — Redis, fails soft if Redis isn't running
    geminiClient.js    — generic wrapper: generateJSON(model, systemPrompt,
                         userPrompt), forces JSON-mode output
    summarizer.js       — per-file summarization using geminiClient
    synthesizer.js      — grouping + one synthesis call → repo map
    mermaid.js          — deterministic diagram builder
  agents/
    researcher.js, critic.js, writer.js
    graph.js            — LangGraph.js StateGraph implementing the retry loop
    prompts/            — every system prompt in its own file, separate
                          from logic (this is what gets iterated on most)
  models/schemas.js      — Zod request validation
frontend/index.html      — single self-contained HTML file (Tailwind CDN,
                           Mermaid CDN, marked.js for markdown render), no
                           build step. NOT the final intended frontend — a
                           proper React+Vite rebuild was deferred until the
                           pipeline itself was validated.
```

### Key design decisions worth remembering

- **Researcher and Critic are deliberately separate LLM calls**, not one
  prompt asking for both. A single model asked to generate AND verify its
  own claims in one pass tends to rubber-stamp itself — known LLM failure
  mode. Separation forces genuine re-examination.
- **Critic only sees evidence for files actually cited** by the claims
  being checked (not the whole repo) — keeps the prompt lean and scoped.
- **LangGraph.js was chosen specifically for the retry loop**, not
  decoratively. The justification: `allVerifiedClaims` needs to
  *accumulate* across iterations (concat reducer) while
  `lastRejectedFeedback` needs to *replace* each round (only the latest
  round's rejections get fed back) — that dual merge behavior is exactly
  what LangGraph's channel/reducer model makes explicit, versus
  hand-tracking mutable state through a for-loop.
- **RAG was explicitly ruled out for this project.** The file set is
  already known/bounded (it's the repo) — there's no "search an unknown
  corpus" problem here, so a vector DB/embeddings would be unjustified
  complexity, not a real requirement.
- **Model names are read from `.env` (`FLASH_MODEL`/`PRO_MODEL`), not
  hardcoded** — Gemini model names get retired by Google regularly (the
  1.5 family already has been), so hardcoding was identified as a trap.

### A real bug found and fixed (good interview material, keep this)

`cache.js` had a bug where `getCached()`/`setCached()` checked
`if (!redisAvailable) return` **before** ever calling the function that
actually initiates the Redis connection. Since `redisAvailable` started
`false` and nothing else called that function, the connection never
fired — caching silently did nothing on every run, even with Redis
healthy. Found by testing the module against a real (fake, in-process)
Redis server rather than just reading the code — confirmed zero
connections before the fix, successful `SET`/`GET` commands after moving
the `.connect()` call to fire unconditionally at module load.

## 4. Current status — what's actually done vs. not

**Built and syntax/load-verified:**
- Full backend pipeline (all files above), including the LangGraph retry loop
- Single-file HTML frontend that calls it and renders README + Mermaid +
  verification panel + tech-stack grid
- The cache.js bug fix

**NOT yet done (be honest about this in any future planning):**
- Never actually run end-to-end against a real repo with real API keys —
  `verification.iterations_used` in a real response has not yet been
  observed, so "the retry loop works" is verified-by-code-review, not
  yet verified-by-running.
- No benchmark table (token counts / latency / cost on a large repo) —
  was identified as necessary credibility evidence, not yet produced.
- No case-study writeup of a real prompt-tuning failure (beyond the
  cache.js bug, which does count as one).
- No PR-review v2 pillar built yet (scoped in discussion, not started).
- No auth, no database, no multi-user persistence — everything today is
  stateless beyond the Redis cache.
- Frontend is still the throwaway single-file version, not the intended
  React+Vite rebuild.

## 5. Product positioning — handle with care

Repeated theme across this project: **resist scope creep, and don't claim
more than what's built and proven.** Multiple rounds of "is this just an
LLM wrapper" concern were addressed by (a) pointing at the Critic's
evidence-constrained verification as genuinely non-generative, and (b)
insisting that the *proof* (running it, seeing it reject a real bad
claim, benchmarking it) is what actually settles the wrapper question —
architecture alone doesn't.

**Established sequencing rule, keep applying it:** validate/prove the
current pipeline before adding new surface area (new features, workspace,
auth). Every new idea should be evaluated against "does this reuse the
Critic's evidence-grounding pattern, or is it new unrelated surface area."

## 6. THE OPEN DISCUSSION — Developer Workspace (what to continue in the new chat)

The next planned evolution: turn this from a one-shot tool into a
**"developer workspace"** — login, persistent per-user projects, notes.

### Core workspace features already agreed on
1. Project Dashboard (list of a user's projects, status badges)
2. Add Project flow (paste URL → runs existing `/generate` → persists
   against a `Project` record instead of just returning once)
3. Project Detail view (README/diagram/verification panel, now persistent)
4. Notes per project (free-text, scoped to a project)
5. Re-analyze / refresh (re-run pipeline, surface diff since last run —
   made easy by the existing cache-by-tree-sha design)

### Later/stretch workspace ideas discussed
6. Diff view across re-analyses ("what changed since last time")
7. Cross-project search ("which of my projects use Redis")
8. Public/shareable project page (a link a recruiter can open)

### Additional features being weighed (this session's discussion, unresolved)
- **PR Review** — top recommendation for a second pillar. Reuses the
  Critic's evidence-verification pattern applied to a diff instead of a
  full repo (does this diff's evidence support that it's safe/consistent
  with the codebase). Cheapest to add given the Critic already exists.
- **Grounded Codebase Q&A ("Ask This Repo")** — my strongest new
  suggestion this session, not yet built. A chat box for asking questions
  about a codebase, where answers cite actual files and carry a
  verified/uncertain marker — directly reuses the Researcher/Critic
  evidence-citation pattern, differentiates from generic AI chat tools
  (e.g. Copilot Chat) that don't ground answers the same way.
- **AI-summarized branch/PR comparison** — a reframe of "let friends see
  each other's branches" (explicitly rejected as originally framed,
  since GitHub's own compare/diff view already does that better than
  anything buildable solo) into something GitHub doesn't do: a
  plain-English, evidence-grounded explanation of what two branches are
  *trying to do*, not just line diffs.
- **Summary PDF export** — low effort, reuses the same reportlab pipeline
  already built for this project's own documentation PDF; point it at a
  project's README+diagram+verification data instead.
- **Onboarding checklist generator** — reuses the Writer agent with a
  different prompt (env vars, install steps, ports inferred from repo map).
- **Similar-open-source-project search** — given extracted tech
  stack/features, query GitHub's search API for comparable repos. New
  but low-complexity (mostly plumbing, no new AI agent).

### Explicit warning to carry into the new chat
This is the exact moment scope creep risk is highest — many good ideas
stacking up (workspace + PR review + Q&A + branch comparison + PDF +
checklist + similar-repo search), on top of an MVP that hasn't been fully
run/proven yet. The standing recommendation was: **pick ONE new
capability next (leaning toward Grounded Codebase Q&A or PR Review),
ship it, THEN move to the workspace/auth layer** — not parallelize
several of these.

### What a fresh chat should help with next
Likely next steps, in order: (a) decide between PR Review vs. Grounded
Q&A as the next single addition, (b) scope its architecture reusing
`critic.js`'s evidence-scoping pattern, (c) only after that, design the
workspace's DB schema (`User`, `Project`, `Note`) and auth approach
(suggested: JWT in httpOnly cookies, same pattern already used in a past
project — blog.vani — so it's not unfamiliar), (d) plan the React+Vite
frontend rebuild that the workspace will actually need (the current
single-HTML-file frontend won't scale to multi-screen + auth state).
