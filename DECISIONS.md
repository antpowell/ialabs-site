# DECISIONS.md

Agent/owner log of judgment calls, per the implementation spec (Â§0). Newest first.

## 2026-12-25 - Static Focus Marks default, preview-only dev mode, forms hardening

**Context:** the 2026-12-19 checkpoint had shipped a D1-backed live button default, a publish API, and a dev panel that could change the site-wide style. Review of the staged changes showed the publish UI was dead code (the API was removed to preserve static HTML caching) and the CI syntax check only checked the first file.

**Decisions:**

1. **Static default:** `BaseLayout.astro` hardcodes `data-button-style="focus-marks"`. Remove D1 `site_settings` table/seed, `functions/api/site/button-style.js`, `functions/_site-settings.js`, and `BUTTON_DEV_KEY` from `.dev.vars.example`. `_middleware.js` no longer reads D1 or rewrites HTML, so `Cache-Control`, `ETag`, and 304 responses stay static.
2. **Preview-only dev mode:** the hidden panel switches button direction and logo previews in localStorage only. Remove live-default status, publish button, confirm/key input, status output, and all publish CSS/JS. Footer states "Preview only - saved in this browser"; Exit restores `focus-marks` and the original logo and clears `ia-ui-dev`, `ia-button-direction`, `ia-ui-dev-panel`, `ia-logo-option`.
3. **Forms hardening:** require same-origin requests, cap bodies at 32 KB, truncate user-agent to 512 chars, require `IP_HASH_SALT` (503 if unset).
4. **Headers/CSP:** CSP allows Cloudflare Insights and Buttondown form actions; HSTS and Permissions-Policy added.
5. **CI:** run unit tests and one `node --check` per function file (`functions/_middleware.js`, `functions/api/forms/_lib.js`, `functions/api/forms/[form].js`) before build; Cloudflare Pages deploy command must be `npx wrangler pages deploy dist --project-name=ialabs-site` (or `npm run deploy`); `wrangler.toml` must not set Pages-unsupported observability fields.
6. **Courses:** add `/courses/` index linking course entries.

**Verification:** 33 unit checks pass (`node tests/unit/*.mjs`), `node --check` passes for all checked function files, and a static reference sweep confirms no publish-API or dead-selector references remain. Full `npm run build`/browser E2E remains owner-run (sandbox `spawn EPERM`).

## 2026-12-19 â€” IAVision CTA spacing, Focus Marks buttons, hidden dev mode, live default

**Update 2026-12-25:** decisions 5-8 (D1 live default, publish API, BUTTON_DEV_KEY, panel confirmation) are superseded by the 2026-12-25 entry; the dev panel is now preview-only and the site default is static.

**Context:** owner asked for equal top/bottom padding in the IAVision "Start Learning Free" band, iterated button designs, liked Focus Marks without the starting dot, and asked for a hidden developer mode to switch between Pick A (Signal Pill), Final direction (Focus Marks), and Last (Hover Rule). Final request: set the default from the panel in production so it changes the live button for everyone.

**Decisions:**

1. **IAVision spacing:** keep `.section` on the promo `<section>` so it uses the shared `padding-block: var(--space-section)`; add `.promo-band` optical trimming (last child margin, eyebrow half-leading) so the visible top and bottom gaps match. No one-off pixel padding.
2. **Button system:** create `src/styles/buttons.css` imported after `global.css`; remove the old pill/outline/nav-toggle/search-placeholder rules from `global.css`. A new base layer avoids the old `background` shorthand resetting the Focus Marks scan-bar `background-size`. Focus Marks is the default: square plate, four gradient corner marks, scan bar, CSS-only trailing arrow; no starting dot/pip. Direction overrides live in `src/styles/ui-dev.css` scoped to `html[data-button-style="..."]`.
3. **Direction contract:** `signal-pill` = Pick A, `focus-marks` = Final direction, `hover-rule` = Last. `focus-marks` remains the default when no setting exists. The Last direction uses 8px corners, no marks, and a 3px `#187a45` rule that sweeps left-to-right on hover/focus.
4. **Hidden UI dev mode (button + logo):** `?dev=buttons` (also `?dev=1`, `?dev=true`, `#dev`) enables it; `?dev=0|off|false` exits; `?style=...` preselects. `Alt+Shift+B` toggles the panel once enabled. Nothing links to it. State lives in localStorage `ia-ui-dev`, `ia-button-direction`, `ia-ui-dev-panel`. Close keeps the preview; Exit clears dev keys and restores the live/local default.
5. **Live default for everyone:** store `button_style` in D1 `site_settings`; `functions/api/site/button-style.js` exposes public `GET` and protected `POST` (`Authorization: Bearer <BUTTON_DEV_KEY>`; 503 if the Pages secret is unset, 401 wrong key, 400 invalid style). `functions/_middleware.js` injects `data-button-style` into the HTML `<html>` start tag and marks HTML `Cache-Control: no-store`. The table is in `db/schema.sql` and is auto-created on first write.
6. **Localhost default:** local/private hostnames read/write `ia-button-local-default` in localStorage and never call the publish API or ask for a key, because Pages secrets are not available to `astro dev`. The panel labels this "Local default" and says no network request is made. This is per-browser, persists across reloads, and is restored by Exit dev mode.
7. **Panel confirmation:** production publishing is a two-step inline confirm: select direction, choose "Set as default for everyone", enter `BUTTON_DEV_KEY`, then "Confirm live default". The key is only used for that POST and is not persisted. The panel shows the current live style from `/api/site/button-style`.
8. **Environment:** `.dev.vars` is gitignored and holds a generated local `BUTTON_DEV_KEY`; `.dev.vars.example` documents the placeholder. The production secret must be set separately with `wrangler pages secret put BUTTON_DEV_KEY --project-name=ialabs-site`. No secret is committed.

**Verification:** Node mock-DOM tests passed for the local default flow and the D1 live-default/API/middleware flow; `node --check`, PostCSS parse, and Astro compiler parse passed; temp test files removed. Full `npm run build`/browser E2E is owner-run because the agent sandbox hits `GenerateContentTypesError` â†’ `spawn EPERM`; the latest source is **not built or deployed**.

**Status:** source checkpoint commit `022ab4f` (not pushed; `origin/main` is 1 behind). Project-management docs updated in `Option2/PROGRESS.md`, `HANDOFF-PROMPT.md`, `TECHNICAL-LEARNINGS.md`, and this log.

## 2026-12-18 â€” Variant B Self-Hosted Forms (D1 + Resend)

**Decision:** build Option 2 Variant B directly instead of routing forms through Formspree or a similar service. Owner confirmed permanent waiver records are required (ADR-03 T1 answer YES on 2026-12-15) and the site will be hosted on Cloudflare (account `aeb6cde3ff5f0ed106886e26a066c5db`). UAT host is `https://ialabshtx.org` until cutover; `ialabsofficial.org` stays on WordPress for now.

**Update 2026-12-18 (UAT checkpoint):** deployed to `https://ialabshtx.org` (D1 `3aded858-b696-4145-bb24-2e49330df359`) and live-verified: invalid POST -> 400 with per-field errors, honeypot -> 200 silent drop, valid POST -> 303 to `/thanks/registration/`, all `/thanks/*` pages 200. Two follow-ups: Cloudflare Pages silently dropped the `Content-Security-Policy` line from `public/_headers` while applying the other headers, so CSP moved to `functions/_middleware.js` (remove the dead line from `_headers`); and the T5 `.md` blog slugs were fixed with `postSlug()` in `src/data/posts.ts` + `[slug].astro`, `iavision/index.astro`, `feed.xml.ts`. Both need the next build+deploy to verify.

**Update 2026-12-25 (deploy fix):** Cloudflare Git builds were running bare `npx wrangler deploy`, which fails on this Pages project (`pages_build_output_dir`). Set the Cloudflare Pages build deploy command to `npm run deploy` (or `npx wrangler pages deploy dist --project-name=ialabs-site`). Removed the Pages-unsupported `[observability]` and `[observability.traces]` fields from `wrangler.toml`. The GitHub Actions deploy workflow was replaced by CI-only because the repo has no `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` secrets; Cloudflare Git integration is the deploy path.

**What was built (T7):**

- `FormBlock.astro` + `form-types.ts` render the three forms (registration, waiver, resources) from field definitions, with honeypot `_gotcha`, `_subject`, and a progressive-enhancement script.
- `src/scripts/formblock.ts` intercepts submit same-origin: inline field errors (`aria-invalid` plus adjacent message), generic error, 429 rate-limit message, and an inline success panel focused on show. With JS off the native POST still works.
- `functions/api/forms/_lib.js` validates, hashes the IP (SHA-256 + `IP_HASH_SALT`), stores one D1 row, rate-limits 5 submissions per minute per form+IP, sends a best-effort Resend notification to `NOTIFY_EMAIL`, then answers JSON or 303 to `/thanks/<form>/`.
- `db/schema.sql` submissions table (`form` CHECK includes newsletter/enroll for later use), `wrangler.toml`, `.dev.vars.example`, `.github/workflows/deploy.yml` (wrangler pages deploy).
- Three `/thanks/` pages; CSP is now self-only (formspree.io removed); `src/data/events.yaml` (Q1) drives the event select through `upcomingEvents()`.
- Verification: `node:sqlite` unit tests cover validators plus rate-limit SQL (14 checks) and the handler end-to-end with a stubbed Resend (8 checks); all pass.

**Deliberate differences from the spec:**

1. Recipient email: spec A.5 names `Invisionautomation@outlook.com`, which does not look like an address belonging to this client. The spec value remains the default but `NOTIFY_EMAIL` overrides it; the owner should confirm the address.
2. Email provider: the spec only requires a notification email. Resend was chosen because it has a native Cloudflare integration, but no API key exists yet, so notifications are best-effort until `RESEND_API_KEY` is set.
3. Auto-reply to submitters is NOT implemented (needs a transactional template and a verified sender); only the owner notification is sent.
4. The `event` select shows only events dated today or later; when none qualify it renders the spec empty state string.
5. Builds cannot run inside the agent sandbox (Windows spawn EPERM in Vite/esbuild), so the owner runs `npm run build`. The e2e specs were updated to the self-hosted contract and are executed after deploy.

## 2026-12-16 â€” Astro 5.x Content Collection Schema Fixes + Course Page Asset Handling

**Critical discovery:** Astro 5.x explicitly forbids defining `slug` in content collection schemas. The error message "slug: Required" is misleading â€” it actually throws `ContentSchemaContainsSlugError` when slug appears in the schema definition. Slugs are auto-generated from filenames and available via `entry.id`.

**Changes made:**

1. **Removed slug from posts schema** (`src/content/config.ts`):
   - Deleted `slug: z.string()` from the posts collection schema
   - Updated all references from `post.data.slug` â†’ `post.id`:
     - `src/data/posts.ts` (sortPosts tie-breaker)
     - `src/pages/iavision/[slug].astro` (getStaticPaths params + prev/next links)
     - `src/pages/iavision/index.astro` (post card hrefs)
     - `src/pages/feed.xml.ts` (RSS feed URLs)

2. **Course page YouTube facade** (T8 preparation):
   - Added `videoThumbnail: image().optional()` to courses schema using Astro's function-form schema with injected `image()` helper
   - Fixed `src/content/courses/stem-explorers/index.md`: moved inline markdown image to frontmatter with correct relative path (`../../../assets/img/posts/youtube-I33ExhNW5WQ.webp`)
   - Created `src/pages/courses/stem-explorers/index.astro`: renders course entry with YouTube facade (thumbnail + outbound link, no iframe per DECISIONS.md T2 decision)
   - Fixed import path in course page: `../../../layouts/BaseLayout.astro` (3 levels up from nested directory)

3. **Gallery aspect ratio fix** (`src/styles/global.css`):
   - Problem: 63 gallery images have 3 different aspect ratios (56 landscape 1.5:1, 6 portrait 0.67:1, 1 ultra-wide 3.52:1) causing uneven grid rows with empty space
   - Solution: Added `grid-auto-rows: 1fr` to `.gallery-grid`, moved `aspect-ratio: 3/2` from img to `.gallery-item` container, set img to `width: 100%; height: 100%; object-fit: cover; aspect-ratio: auto`
   - Result: All gallery items now have identical dimensions with center-crop, zero empty space

4. **Carousel aspect ratio fix** (`src/styles/global.css`):
   - Problem: Home page carousel ("MEET US IN THE FIELD" section) has 16 slides with 3 different aspect ratios (14 at 1.5:1, 1 portrait at 0.67:1, 1 slightly wider at 1.42:1) causing uneven slide heights and empty space
   - Solution: Applied same pattern as gallery â€” added `aspect-ratio: 3/2` to `.carousel-slide` container with `overflow: hidden`, changed img from `height: auto` to `height: 100%; object-fit: cover; aspect-ratio: auto`
   - Result: All 16 carousel slides now have uniform 3:2 dimensions with center-crop, consistent height across all slides, zero empty space

5. **Carousel auto-rotation + wrap-around** (`src/scripts/carousel.ts`):
   - Problem: Original carousel had no auto-rotation and disabled prev/next buttons at ends (no wrap-around)
   - Solution: Complete rewrite with:
     * Auto-rotation every 5 seconds (configurable via `AUTO_ROTATE_DELAY`)
     * Wrap-around navigation: pressing "prev" on first slide goes to last; pressing "next" on last slide goes to first
     * Pause on hover/focus, resume on mouse leave/blur
     * Keyboard navigation (arrow keys) with wrap-around
     * Manual scroll tracking to keep currentIndex in sync
     * Respects `prefers-reduced-motion` for smooth vs instant scrolling
   - Result: Carousel now auto-rotates continuously, wraps at both ends, pauses when user interacts, and resumes automatically

**Root cause analysis:** The original T5 work created `src/content/config.ts` but never successfully built because of the slug schema issue. This was exposed when attempting to add the course page and run a full build. The "webp not found" error for the YouTube thumbnail was a separate path resolution issue that only manifested after content collection validation was triggered. Both gallery and carousel had the same underlying problem: CSS that allowed variable heights based on image content, rather than enforcing consistent dimensions.

**Build verification:** âœ“ Build succeeds â€” 17 pages built, all 8 blog posts render correctly, RSS feed generated, Pagefind search index created, course page renders with proper asset handling.

## 2026-12-16 â€” T5 + T6 complete: blog, RSS, gallery, Lightbox

- **Q5 (Privacy / Terms links):** the blog sidebar renders Contact (/info/) only;
  Privacy and Terms & Conditions are omitted because no pages exist yet (the current
  site links them to WordPress.com defaults). Re-add when the owner provides pages.
- **Post hero rendering (resolved 2026-12-16):** the posts schema uses the function form with Astro's injected image() helper (spec 9.1); the relative hero path resolves against each post file at build time, the WebP bundles through the asset pipeline, pages get full metadata (src/width/height), and a missing file fails the build. The earlier plain-path hero would 404 because /assets/img/posts/ is not deployed. Markdown body image refs ride the same pipeline, so src/assets/img/posts/ stays in src/ - single deployed copy, 8 MB budget intact.
- **Pagefind build step:** the build script is now "astro build && pagefind --site dist" so the search index and UI assets ship in dist (T5 acceptance: search finds posts).
- **Verification fixes (2026-12-16):** tsc --noEmit (green after fixes) surfaced latent breakage in never-compiled code: feed.xml.ts had a corrupted closing-tag line and post.slug (now post.data.slug); index.astro had the same post.slug bug plus hero.src/.width/.height access (hero is a plain string); lightbox.ts needed non-null assertions inside guarded closures. All four .astro templates re-checked with @astrojs/compiler transform: 0 diagnostics. Full astro build still needs an unsandboxed shell (spawn EPERM inside session terminals).
- **Prev/next semantics:** Previous = older post (WordPress convention), Next =
  newer; the chain is complete across all eight posts and only the two ends lack
  a link (expected per the E2E contract).
- **Gallery alts:** placeholder alt text ("IA LABS STEAM program photo N") until the
  owner refines them â€” the media library carried 1/193 alt texts. Owner follow-up
  tracked; grid count 63 (the audit said 65; the live YAML wins, recorded at T2).
- **Comments:** post pages carry a #comments mount with data-comments-flag="off";
  the provider is deliberately unnamed pending the giscus decision.
- **Recovery note:** src/content/config.ts and src/data/posts.ts were deleted by a
  tooling accident on 2026-12-16 and were never committed; they were recreated the
  same day from the contracts recorded in feed.xml.ts and iavision/index.astro.
  The build verifies them.
- **Pagefind:** post bodies are indexed via data-pagefind-body on the article;
  Header/Footer keep data-pagefind-ignore; search mounts lazily on first
  interaction (spec 11.1).

## 2026-12-15 â€” E2E Test Architecture Implemented

**Status:** Complete test suite infrastructure created for T1-T4 (current) and T5-T11 (planned). No source code modified; black-box testing only via Playwright MCP tools.

**New directory structure:** `tests/e2e/` added outside Â§4 file tree:
- `README.md` â€” Execution guide, tier model, tool mapping
- `helpers.md` â€” Canonical assertion snippets for all test patterns
- `specs/` â€” 8 specification files covering 13 test suites (N, M, H, W, A, P, X, L current; B, S, R, G, F, C, D planned)
- `results/latest.md` â€” Pointer to most recent run summary
- `.gitignore` updated to exclude `RUN-*` result files

**Design rationale:** Per TEST-SUITE-DESIGN.md Â§2.1, this is MCP-driven scripted verification (not a test-runner project) because the dependency allowlist (Â§2: astro, sitemap; pagefind + sharp dev) forbids adding `@playwright/test`. The agent acts as runner; browser is real Chromium via Playwright MCP tools.

**Two-tier model:**
- **Current tier (must pass today):** Suites N, M, H, W, A, P, X (partial), L-01 â€” validates T1-T4 features already built
- **Planned tier (discovery mode):** Suites B, S, R, G, F, C, D, L-02â€¦L-04 â€” pre-written for T5-T11, execute with gate probes that record `GATED(Tn)` when prerequisites absent

**Key invariants enforced:**
1. Black-box only â€” never import from `src/`, never modify source files during test runs
2. Production build subject â€” always test `npm run preview` output (dist/), not `astro dev`
3. Deterministic environment â€” port 7100, desktop 1280Ã—800 default, mobile 375Ã—800
4. No external side effects â€” intercept all Formspree/Buttondown/Square submissions via `page.route()`
5. Evidence on failure â€” screenshots + evaluated values for every FAIL/GATED-ANOMALY
6. Server lifecycle discipline â€” kill preview at run end, confirm port free
7. Canonical data read â€” assertions track repo data files (gallery.yaml=63 images, not spec's stale 65)

**Coverage traceability:** Every build spec section (Â§5-Â§16) maps to specific test IDs in the catalog. See TEST-SUITE-DESIGN.md Â§7 for complete matrix.

**Maintenance rules:** When T5/T6/T7/T8 lands, flip matching suites from planned to current, delete gate probes, re-run full suite. New features require new suite design first (design-before-test principle).

**No new dependencies added.** All testing uses existing Playwright MCP tool set available in the agent environment.

## 2026-12-15 â€” T3 + T4 complete: home page, About, and the T4 shells

**Status:** T3 âœ… and T4 âœ…. `npm run build` green, 8 pages. Task-level detail in `PROGRESS.md`.

**Live-vs-spec deltas (live won for content, per Â§0/Â§17 rule):**
1. **Â§8.1 item 6 lists 3 accordions; the live "What we do." section has 4.** Live has a
   **`Community Outreach`** accordion first (body: "At IA LABS, we're on a mission to transform
   lives through the power ofâ€¦"). Included all four â€” dropping it would be a parity regression
   (C4). Spec Â§8.1 should be corrected to four.
2. **Testimonials heading.** Â§8.1 item 5 names no heading; the live page's H2 is **"Trusted by
   Families and Communities"**. Used the live heading.
3. **Two stray characters in live copy were dropped:** "the quality of their equipment rooms **:**"
   (trailing space-colon) and the CTA paragraph's trailing "**â€**" after "doorstep.". Both are
   typos, not content; Â§8.1's own text omits them. Owner: say the word and they go back in.
4. **Â§8.2 (About) lists no images, but the live page has three image placements.** Reproduced
   them: a cover image behind the "About IA Labs" title (`img_6641`), the floated image in "Who We
   Are" (`Screenshot-2026-01-04â€¦`), and the eight-photo strip that closes the page. All eight
   strip photos resolve from `gallery.yaml` variants. This is live parity, not a new feature â€”
   but it is beyond Â§8.2's text, so flagging it.
5. **Â§8.2 item 5 says "same three stats as Home"** â€” used `stats.yaml` verbatim. Live's About page
   appends qualifiers ("â€¦through our programs", "â€¦across Houston communities", "â€¦in every
   workshop"). Left them out per the spec; add them to `stats.yaml` if wanted.

**Spec deviations (spec wins for structure, deviations logged per Â§0):**
6. **Green H2s use `--color-primary-action` (#187a45), not `--color-primary` (#2ecc71).** Â§8.1
   items 2/4/6 say "H2, green", but Â§5 forbids `--color-primary` as text on white and Â§16.4
   requires AA. The action token is 5.4:1 on white and reads as the same brand green. Measured
   contrast on every CTA afterwards: 5.37 / 8.51 / 14.44:1.
7. **Plain `<img srcset>` instead of `<Image />` for gallery/carousel/hero.** Â§4's path note
   prefers `astro:assets`' `<Image />`, but Â§8.5 pins the exact `img` markup with a 400/800/1200w
   srcset and Â§13.2/Â§16 impose a hard total-WebP budget. T2 already produced those exact variants;
   re-encoding through `<Image />` would regenerate them and risk the budget. Built the srcset from
   the shipped variants instead. Deployed WebP after T3/T4: **5.45 MB** (posts/misc land in T5/T6,
   projected ~7.7 MB â‰¤ 8 MB).
8. **Bridge-card icons are CSS backgrounds on a `<span aria-hidden>`, not `<img>`.** They are
   decorative 40Ã—40 glyphs; a background needs no alt and Â§16 requires a *non-empty* alt on every
   `<img>`, so this satisfies both rules without adding screen-reader noise.
9. **`info.astro` H1 stayed "Information".** The live page's title/H1 is "Register" (a WordPress
   page-title artifact); the nav label is INFORMATION. Kept H1 = "Information" per the spec's own
   naming of the page, while the `<title>` remains the spec-mandated `Register â€“ IA LABS`.

**Implementation notes:**
10. **New file `src/data/images.ts`** (Â§4 requires a DECISIONS entry for files not in the tree
    list). Holds the `import.meta.glob` variant maps + `imageSet()`/`galleryImage()` so pages and
    the carousel build srcsets from one place. T6 (gallery) will reuse it.
11. **`stats.yaml` reshaped to nested `value`/`label` pairs**, and display order moved into
    `load.ts` as `statList` â€” the minimal parser has no list syntax. `stats` is now
    `Record<string, Stat>` instead of a flat string map.
12. **Parser bug fixed: CRLF line endings.** `parseSimpleYaml` split on `'\n'` only, and because
    `.` never matches `\r`, every `key: value` line in a CRLF file was silently dropped (key lines
    survived, so `gallery.yaml` parsed to 79 empty objects). `gallery.yaml` is 100% CRLF â€” it is
    the first CRLF data file we consume, so this was latent since T1. Now splits on `/\r?\n/`.
    Anyone adding a data file should keep this in mind.
13. **Global JS consolidated.** T1 shipped two inline scripts (header hamburger in `Header.astro`,
    year in `Footer.astro`); adding the carousel made 3 per home page, over Â§16's "â‰¤ 2
    scripts/page". Both micro-behaviors moved into one module in `BaseLayout.astro`. Now: 2 on
    Home (base + carousel), 1 on every other page.
14. **Secondary buttons on navy were unreadable** (dark-green text on navy). `.hero .btn-outline`
    /`.band-navy .btn-outline` now force white text/border *and* `background: transparent` â€”
    `.band-navy .btn` sets a filled #2ecc71 background that otherwise wins on the outline button
    (white on #2ecc71 â‰ˆ 1.9:1, fails AA).

## 2026-12-15 â€” ADR-03 T1 ANSWERED (YES); repo moved; SQLite-vs-Postgres opened

**ADR-03 trigger T1 â€” answered: YES.** Owner statement: *"we will want to keep the waivers."*
The org needs permanent, queryable waiver/registration records. Per spec Â§17 this was the one
blocking question before extraction; extraction (T2) already completed under the old assumption
that it was record-agnostic, so no T2 rework is required.

**Consequences (spec Â§A.1):** a confirmed trigger activates Appendix A (Variant B: Go + htmx,
SQLite, self-hosted). **Two follow-on decisions are OPEN â€” do not assume either:**
1. **Sequencing:** (a) finish Variant A (Astro/Cloudflare Pages) and go live, then migrate, or
   (b) build Variant B directly and skip Variant A provisioning. T3/T4/T5/T6 are identical across
   both variants; T6.5/T7 are Variant-A-specific and are therefore held. Interim exposure under
   (a): Formspree's free-tier archive is 30 days, so waiver submissions during the Variant A
   period live only in the org inbox (Â§10.3) â€” that inbox becomes the system of record until
   Variant B or the quarterly export habit exists.
2. **Database:** spec A.2/A.6 pin SQLite + Litestream as normative. Owner asked whether PostgreSQL
   is viable instead. Analysis delivered 2026-12-15 (see below); **no change decided yet.** If
   PostgreSQL is adopted it is a deviation from normative A.2/A.6 and requires an amendment to
   Appendix A plus a new backup toolchain (WAL-G or pgBackRest; Litestream is SQLite-only).

**Repo location changed.** The two project folders were consolidated; all absolute paths in
`HANDOFF-PROMPT.md`, `PROGRESS.md`, and this repo's docs were refreshed to:
- project repo `C:\Engineering\ai_sites\ia_labs_platform_move+redesign\ialabs-site\`
- docs `â€¦\ia_labs_platform_move+redesign\iaLabs\ia-labs-rebuild-docs\Option2\`
(previous paths pointed at `C:\Engineering\ai_sites\â€¦` and no longer resolve.)

## 2026-11-14 â€” T2 extraction: deltas, judgment calls, follow-ups

Owner green-lit T2 with the ADR-03 T1 question still open (it only affects T7 form wiring and
T12 archive scope â€” extraction itself is record-agnostic). **The question remains open.**

**Drift vs. the 2026-08-04 audit (live wins for content, per Â§3):**
- Gallery page has **63 unique images, not 65** (3 Jetpack slideshows: 26+20+17). T2's "â‰¥ 65"
  acceptance is met against live reality; flagged to owner.
- Homepage is **not exposed in the REST pages list**; pulled as live HTML
  (`originals/homepage.html`, 194 KB, hero copy confirmed present).
- Homepage hero is a **video cover block** (`RPReplay_Final1767037786.mov`, navy `#1a2b3c` 70%
  dim overlay â€” matches `--color-navy`), not a photo. Â§8.1 assumed `hero.jpg`. Decision: static
  frame extracted at 40% duration â†’ `src/assets/img/hero.webp` (960Ã—444, 29 KB â€” meets the
  â‰¤250 KB hero budget; a sharper owner-supplied photo can replace it anytime).
- Media API header says 205 items but only **193 are anonymously accessible** (consistent across
  page sizes; 12 are not public â€” they can't be referenced by public pages). All 193 originals
  archived under `originals/uploads/YYYY/MM/`.
- Second video (`Screen-Recording-2025-12-29â€¦.mov`) is **referenced nowhere** â€” not migrated.

**Embeds (Â§13.1 step 4):** 2 YouTube iframes (post `ia-labs-popsicle-fan-project-2025`, course
intro) â†’ replaced with thumbnail facades + outbound links (thumbnails downloaded, WebP'd).
Hero `.mov` â†’ static frame above. No `frame-src` CSP change needed for YouTube.

**Course (Â§9.2 verification):** no lesson post type in REST (`lessons`, `tutor_lesson` â†’ 404);
course page has no lesson links. Lesson bodies **do not exist** â€” curriculum is the outline in
the course description: 4 zones, 8 lessons, 4 quizzes (inventory:
`originals/manifest/lesson-inventory.json`). T8 will build lesson pages from outline notes;
owner should supply real lesson content if more is wanted.

**Optimization:** gallery 63Ã—3 widths (q65/62/60), carousel deduped â€” 14 of 16 slides reuse
gallery variants, 2 carousel-only (q72/76/76); post images single 1200w q72 (heroes get srcset
from `astro:assets` at render); page misc q80. **Total WebP 7.66 MB â‰¤ 8 MB budget**; hero 29 KB
â‰¤ 250 KB. Quality settings recorded here in case re-tuning is needed.
`gallery.yaml`: 63 ordered images + 16 ordered carousel picks (dir = gallery|carousel).

**Follow-ups for owner:** (1) all 63 gallery alts are auto-generated placeholders
("IA LABS STEAM program photo N") â€” media library had alt text on 1/193 items; refine in
`src/data/gallery.yaml`. (2) Post excerpts are derived from first paragraphs. (3) Homepage
carousel slide 1 is a screenshot graphic, not a photo â€” kept as-is per live.

**Parser:** `src/data/load.ts` extended to arbitrary map nesting for `gallery.yaml`
(no new dependencies).

**Fonts:** Albert Sans ships from Google Fonts as a **single variable woff2** (both weight
blocks serve the identical file), so `public/assets/fonts/` holds one
`albert-sans.woff2` (32 KB) with `@font-face font-weight: 100 900` â€” deviation from Â§5's
"two .woff2 files" note, same self-hosted outcome. This closes the T1 font gap.

## 2026-11-13 â€” Variant selection: build Variant A now, Variant B after go-live

Owner decision: build the default static stack (Astro + Cloudflare Pages) first and go live,
then migrate to Variant B (Go + htmx, self-hosted on the owner's own hardware behind Cloudflare
Tunnel) as a post-go-live learning project. This expresses ADR-03 trigger **T3** ("maintainer
prefers owning one small Go server") as an *intention*, not an activation â€” Variant B activates
when the owner confirms the trigger in writing here after go-live. Reversibility per Appendix A.1:
content, markup, and data files carry over.

## 2026-11-13 â€” OPEN (blocking before T2): ADR-03 trigger T1 unanswered

Per spec Â§17: does the org need permanent, queryable waiver/registration records (insurance,
grant audits)? Must be answered in writing here before extraction (T2) begins. Owner has not
answered yet.

## 2026-11-13 â€” T1 scaffold judgment calls

- **Fonts:** `public/assets/fonts/` created per spec Â§5 (self-hosted Albert Sans). The two
  `.woff2` files still need to be downloaded and placed there; until then the fallback stack
  (system-ui etc.) renders, which Â§5 permits.
- **Logo:** Header uses a text lockup placeholder; the real atom logo is extracted from the
  current site at T2 (Â§6.1).
- **Stub pages:** `about`, `info`, `photo-gallery`, `liability-waiver`, `resources`,
  `iavision/index` ship as routing stubs so T1's acceptance ("nav links route") can pass;
  content lands in T3/T4/T5/T7. Spec-mandated titles are already set (`Register â€“ IA LABS`,
  `LIABILITY WAIVER`, `IAVision â€“ IA LABS`).
- **site.yaml loading:** components read `src/data/site.yaml` via a small build-time parser
  (`src/data/load.ts`, `?raw` import) to keep the YAML file canonical without adding a
  dependency beyond the Â§2 allowlist. Replace with a content-collections loader in T5 if preferred.
- **Hamburger JS:** inlined as a module script in `Header.astro` (spec's `src/scripts/` list
  covers carousel/lightbox/forms/course-progress only).
