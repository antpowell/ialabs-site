# DECISIONS.md

Agent/owner log of judgment calls, per the implementation spec (§0). Newest first.

## 2026-12-15 — T3 + T4 complete: home page, About, and the T4 shells

**Status:** T3 ✅ and T4 ✅. `npm run build` green, 8 pages. Task-level detail in `PROGRESS.md`.

**Live-vs-spec deltas (live won for content, per §0/§17 rule):**
1. **§8.1 item 6 lists 3 accordions; the live "What we do." section has 4.** Live has a
   **`Community Outreach`** accordion first (body: "At IA LABS, we're on a mission to transform
   lives through the power of…"). Included all four — dropping it would be a parity regression
   (C4). Spec §8.1 should be corrected to four.
2. **Testimonials heading.** §8.1 item 5 names no heading; the live page's H2 is **"Trusted by
   Families and Communities"**. Used the live heading.
3. **Two stray characters in live copy were dropped:** "the quality of their equipment rooms **:**"
   (trailing space-colon) and the CTA paragraph's trailing "**”**" after "doorstep.". Both are
   typos, not content; §8.1's own text omits them. Owner: say the word and they go back in.
4. **§8.2 (About) lists no images, but the live page has three image placements.** Reproduced
   them: a cover image behind the "About IA Labs" title (`img_6641`), the floated image in "Who We
   Are" (`Screenshot-2026-01-04…`), and the eight-photo strip that closes the page. All eight
   strip photos resolve from `gallery.yaml` variants. This is live parity, not a new feature —
   but it is beyond §8.2's text, so flagging it.
5. **§8.2 item 5 says "same three stats as Home"** — used `stats.yaml` verbatim. Live's About page
   appends qualifiers ("…through our programs", "…across Houston communities", "…in every
   workshop"). Left them out per the spec; add them to `stats.yaml` if wanted.

**Spec deviations (spec wins for structure, deviations logged per §0):**
6. **Green H2s use `--color-primary-action` (#187a45), not `--color-primary` (#2ecc71).** §8.1
   items 2/4/6 say "H2, green", but §5 forbids `--color-primary` as text on white and §16.4
   requires AA. The action token is 5.4:1 on white and reads as the same brand green. Measured
   contrast on every CTA afterwards: 5.37 / 8.51 / 14.44:1.
7. **Plain `<img srcset>` instead of `<Image />` for gallery/carousel/hero.** §4's path note
   prefers `astro:assets`' `<Image />`, but §8.5 pins the exact `img` markup with a 400/800/1200w
   srcset and §13.2/§16 impose a hard total-WebP budget. T2 already produced those exact variants;
   re-encoding through `<Image />` would regenerate them and risk the budget. Built the srcset from
   the shipped variants instead. Deployed WebP after T3/T4: **5.45 MB** (posts/misc land in T5/T6,
   projected ~7.7 MB ≤ 8 MB).
8. **Bridge-card icons are CSS backgrounds on a `<span aria-hidden>`, not `<img>`.** They are
   decorative 40×40 glyphs; a background needs no alt and §16 requires a *non-empty* alt on every
   `<img>`, so this satisfies both rules without adding screen-reader noise.
9. **`info.astro` H1 stayed "Information".** The live page's title/H1 is "Register" (a WordPress
   page-title artifact); the nav label is INFORMATION. Kept H1 = "Information" per the spec's own
   naming of the page, while the `<title>` remains the spec-mandated `Register – IA LABS`.

**Implementation notes:**
10. **New file `src/data/images.ts`** (§4 requires a DECISIONS entry for files not in the tree
    list). Holds the `import.meta.glob` variant maps + `imageSet()`/`galleryImage()` so pages and
    the carousel build srcsets from one place. T6 (gallery) will reuse it.
11. **`stats.yaml` reshaped to nested `value`/`label` pairs**, and display order moved into
    `load.ts` as `statList` — the minimal parser has no list syntax. `stats` is now
    `Record<string, Stat>` instead of a flat string map.
12. **Parser bug fixed: CRLF line endings.** `parseSimpleYaml` split on `'\n'` only, and because
    `.` never matches `\r`, every `key: value` line in a CRLF file was silently dropped (key lines
    survived, so `gallery.yaml` parsed to 79 empty objects). `gallery.yaml` is 100% CRLF — it is
    the first CRLF data file we consume, so this was latent since T1. Now splits on `/\r?\n/`.
    Anyone adding a data file should keep this in mind.
13. **Global JS consolidated.** T1 shipped two inline scripts (header hamburger in `Header.astro`,
    year in `Footer.astro`); adding the carousel made 3 per home page, over §16's "≤ 2
    scripts/page". Both micro-behaviors moved into one module in `BaseLayout.astro`. Now: 2 on
    Home (base + carousel), 1 on every other page.
14. **Secondary buttons on navy were unreadable** (dark-green text on navy). `.hero .btn-outline`
    /`.band-navy .btn-outline` now force white text/border *and* `background: transparent` —
    `.band-navy .btn` sets a filled #2ecc71 background that otherwise wins on the outline button
    (white on #2ecc71 ≈ 1.9:1, fails AA).

## 2026-12-15 — ADR-03 T1 ANSWERED (YES); repo moved; SQLite-vs-Postgres opened

**ADR-03 trigger T1 — answered: YES.** Owner statement: *"we will want to keep the waivers."*
The org needs permanent, queryable waiver/registration records. Per spec §17 this was the one
blocking question before extraction; extraction (T2) already completed under the old assumption
that it was record-agnostic, so no T2 rework is required.

**Consequences (spec §A.1):** a confirmed trigger activates Appendix A (Variant B: Go + htmx,
SQLite, self-hosted). **Two follow-on decisions are OPEN — do not assume either:**
1. **Sequencing:** (a) finish Variant A (Astro/Cloudflare Pages) and go live, then migrate, or
   (b) build Variant B directly and skip Variant A provisioning. T3/T4/T5/T6 are identical across
   both variants; T6.5/T7 are Variant-A-specific and are therefore held. Interim exposure under
   (a): Formspree's free-tier archive is 30 days, so waiver submissions during the Variant A
   period live only in the org inbox (§10.3) — that inbox becomes the system of record until
   Variant B or the quarterly export habit exists.
2. **Database:** spec A.2/A.6 pin SQLite + Litestream as normative. Owner asked whether PostgreSQL
   is viable instead. Analysis delivered 2026-12-15 (see below); **no change decided yet.** If
   PostgreSQL is adopted it is a deviation from normative A.2/A.6 and requires an amendment to
   Appendix A plus a new backup toolchain (WAL-G or pgBackRest; Litestream is SQLite-only).

**Repo location changed.** The two project folders were consolidated; all absolute paths in
`HANDOFF-PROMPT.md`, `PROGRESS.md`, and this repo's docs were refreshed to:
- project repo `C:\Engineering\ai_sites\ia_labs_platform_move+redesign\ialabs-site\`
- docs `…\ia_labs_platform_move+redesign\iaLabs\ia-labs-rebuild-docs\Option2\`
(previous paths pointed at `C:\Engineering\ai_sites\…` and no longer resolve.)

## 2026-11-14 — T2 extraction: deltas, judgment calls, follow-ups

Owner green-lit T2 with the ADR-03 T1 question still open (it only affects T7 form wiring and
T12 archive scope — extraction itself is record-agnostic). **The question remains open.**

**Drift vs. the 2026-08-04 audit (live wins for content, per §3):**
- Gallery page has **63 unique images, not 65** (3 Jetpack slideshows: 26+20+17). T2's "≥ 65"
  acceptance is met against live reality; flagged to owner.
- Homepage is **not exposed in the REST pages list**; pulled as live HTML
  (`originals/homepage.html`, 194 KB, hero copy confirmed present).
- Homepage hero is a **video cover block** (`RPReplay_Final1767037786.mov`, navy `#1a2b3c` 70%
  dim overlay — matches `--color-navy`), not a photo. §8.1 assumed `hero.jpg`. Decision: static
  frame extracted at 40% duration → `src/assets/img/hero.webp` (960×444, 29 KB — meets the
  ≤250 KB hero budget; a sharper owner-supplied photo can replace it anytime).
- Media API header says 205 items but only **193 are anonymously accessible** (consistent across
  page sizes; 12 are not public — they can't be referenced by public pages). All 193 originals
  archived under `originals/uploads/YYYY/MM/`.
- Second video (`Screen-Recording-2025-12-29….mov`) is **referenced nowhere** — not migrated.

**Embeds (§13.1 step 4):** 2 YouTube iframes (post `ia-labs-popsicle-fan-project-2025`, course
intro) → replaced with thumbnail facades + outbound links (thumbnails downloaded, WebP'd).
Hero `.mov` → static frame above. No `frame-src` CSP change needed for YouTube.

**Course (§9.2 verification):** no lesson post type in REST (`lessons`, `tutor_lesson` → 404);
course page has no lesson links. Lesson bodies **do not exist** — curriculum is the outline in
the course description: 4 zones, 8 lessons, 4 quizzes (inventory:
`originals/manifest/lesson-inventory.json`). T8 will build lesson pages from outline notes;
owner should supply real lesson content if more is wanted.

**Optimization:** gallery 63×3 widths (q65/62/60), carousel deduped — 14 of 16 slides reuse
gallery variants, 2 carousel-only (q72/76/76); post images single 1200w q72 (heroes get srcset
from `astro:assets` at render); page misc q80. **Total WebP 7.66 MB ≤ 8 MB budget**; hero 29 KB
≤ 250 KB. Quality settings recorded here in case re-tuning is needed.
`gallery.yaml`: 63 ordered images + 16 ordered carousel picks (dir = gallery|carousel).

**Follow-ups for owner:** (1) all 63 gallery alts are auto-generated placeholders
("IA LABS STEAM program photo N") — media library had alt text on 1/193 items; refine in
`src/data/gallery.yaml`. (2) Post excerpts are derived from first paragraphs. (3) Homepage
carousel slide 1 is a screenshot graphic, not a photo — kept as-is per live.

**Parser:** `src/data/load.ts` extended to arbitrary map nesting for `gallery.yaml`
(no new dependencies).

**Fonts:** Albert Sans ships from Google Fonts as a **single variable woff2** (both weight
blocks serve the identical file), so `public/assets/fonts/` holds one
`albert-sans.woff2` (32 KB) with `@font-face font-weight: 100 900` — deviation from §5's
"two .woff2 files" note, same self-hosted outcome. This closes the T1 font gap.

## 2026-11-13 — Variant selection: build Variant A now, Variant B after go-live

Owner decision: build the default static stack (Astro + Cloudflare Pages) first and go live,
then migrate to Variant B (Go + htmx, self-hosted on the owner's own hardware behind Cloudflare
Tunnel) as a post-go-live learning project. This expresses ADR-03 trigger **T3** ("maintainer
prefers owning one small Go server") as an *intention*, not an activation — Variant B activates
when the owner confirms the trigger in writing here after go-live. Reversibility per Appendix A.1:
content, markup, and data files carry over.

## 2026-11-13 — OPEN (blocking before T2): ADR-03 trigger T1 unanswered

Per spec §17: does the org need permanent, queryable waiver/registration records (insurance,
grant audits)? Must be answered in writing here before extraction (T2) begins. Owner has not
answered yet.

## 2026-11-13 — T1 scaffold judgment calls

- **Fonts:** `public/assets/fonts/` created per spec §5 (self-hosted Albert Sans). The two
  `.woff2` files still need to be downloaded and placed there; until then the fallback stack
  (system-ui etc.) renders, which §5 permits.
- **Logo:** Header uses a text lockup placeholder; the real atom logo is extracted from the
  current site at T2 (§6.1).
- **Stub pages:** `about`, `info`, `photo-gallery`, `liability-waiver`, `resources`,
  `iavision/index` ship as routing stubs so T1's acceptance ("nav links route") can pass;
  content lands in T3/T4/T5/T7. Spec-mandated titles are already set (`Register – IA LABS`,
  `LIABILITY WAIVER`, `IAVision – IA LABS`).
- **site.yaml loading:** components read `src/data/site.yaml` via a small build-time parser
  (`src/data/load.ts`, `?raw` import) to keep the YAML file canonical without adding a
  dependency beyond the §2 allowlist. Replace with a content-collections loader in T5 if preferred.
- **Hamburger JS:** inlined as a module script in `Header.astro` (spec's `src/scripts/` list
  covers carousel/lightbox/forms/course-progress only).
