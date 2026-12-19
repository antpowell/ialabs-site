# IA LABS E2E Test Architecture — Implementation Summary

**Status:** ✅ Complete  
**Date:** 2026-12-15  
**Location:** `ialabs-site/tests/e2e/`  
**Total Documentation:** 136.4 KB across 11 markdown files

---

## What Was Implemented

A complete black-box end-to-end test architecture for the IA LABS site rebuild, based on the design specification in `iaLabs/ia-labs-rebuild-docs/Option2/TEST-SUITE-DESIGN.md`. This is an **MCP-driven scripted verification system** (not a traditional test runner) that uses Playwright MCP tools to execute tests against a production build.

### Key Characteristics

- **No new dependencies** — Uses existing Playwright MCP tool set only
- **Black-box testing** — Never imports from `src/`, never modifies source files
- **Two-tier model** — Current tier (must pass today) + Planned tier (discovery mode for future tasks)
- **Agent-driven execution** — The AI agent acts as the test runner via browser automation tools

---

## Directory Structure Created

```
ialabs-site/tests/e2e/
├── README.md                          # 4.4 KB - Main documentation & execution guide
├── helpers.md                         # 14.3 KB - Canonical assertion snippets
├── specs/
│   ├── 00-global.md                   # 19.3 KB - Suites N, M, A, P, X (current tier)
│   ├── 10-home.md                     # 16.1 KB - Suite H (home page, current tier)
│   ├── 20-about-info-waiver-resources.md  # 12.0 KB - Suite W (shell pages, current tier)
│   ├── 30-blog.md                     # 15.0 KB - Suites B, S, R (T5 blog/search/RSS)
│   ├── 40-gallery.md                  # 10.1 KB - Suite G (T6 gallery/lightbox)
│   ├── 50-forms.md                    # 18.1 KB - Suite F (T7 forms/newsletter)
│   ├── 60-course.md                   # 13.2 KB - Suite C (T8 course/lessons)
│   └── 70-links-redirects.md          # 11.9 KB - Suites D, L (T10/T11 redirects/hardening)
└── results/
    └── latest.md                      # 5.3 KB - Pointer to most recent run summary
```

**Additional files modified:**
- `.gitignore` — Added `tests/e2e/results/RUN-*` exclusion
- `DECISIONS.md` — Added entry documenting the test architecture implementation

---

## Test Coverage Breakdown

### Current Tier (Must Pass Today — T1-T4 Features)

| Suite | Tests | Description | Status |
|-------|-------|-------------|--------|
| **N** | N-01 to N-11 | Navigation, header, footer (all 8 routes) | Ready to execute |
| **M** | M-01 to M-05 | Metadata & SEO (titles, canonical, OG tags) | Ready to execute |
| **H** | H-01 to H-11 | Home page (8 sections, carousel, accordions) | Ready to execute |
| **W** | W-01 to W-09 | About/Info/Waiver/Resources shells | Ready to execute |
| **A** | A-01 to A-05 | Accessibility & progressive enhancement | Ready to execute |
| **P** | P-01 to P-05 | Performance & hygiene (script budget, lazy loading) | Ready to execute |
| **X** | X-01 to X-03 | Infrastructure (404, comments off, analytics conditional) | Partially ready (X-04/X-05 gated) |
| **L** | L-01 | Internal link crawl | Ready to execute |

**Total current tier tests:** ~45 individual test cases

### Planned Tier (Discovery Mode — T5-T11 Features)

| Suite | Tests | Activating Task | Gate Probe | Expected Status Today |
|-------|-------|-----------------|------------|----------------------|
| **B** | B-01 to B-08 | T5 (Blog) | `/iavision/` has post cards | GATED(T5) |
| **S** | S-01 to S-03 | T5 (Search) | `#search` element exists | GATED(T5) |
| **R** | R-01 | T10 (RSS redirect) | Local file check always runs | PASS (local) / GATED(T10) (deploy) |
| **G** | G-01 to G-06 | T6 (Gallery) | Gallery grid images present | GATED(T6) |
| **F** | F-01 to F-12 | T7 (Forms) | `form` in main on `/info/` | GATED(T7) |
| **C** | C-01 to C-07 | T8 (Course) | `/courses/` returns 200 with card | GATED(T8) |
| **D** | D-01 to D-03 | T10 (Redirects) | Local file check always runs | PASS (local) / GATED(T10) (deploy) |
| **L** | L-02 to L-04 | T11 (Hardening) | Deployment-level checks | GATED(T11) |

**Total planned tier tests:** ~35 individual test cases (all currently gated)

---

## Execution Model

### How Tests Run

1. **Build the site:** `npm run build` (must be green)
2. **Start preview server:** `npm run preview -- --port 7100` (background)
3. **Execute suites in order:** N → M → H → W → A → P → X → L-01 → [gated suites]
4. **Record results:** JSONL + markdown summary to `tests/e2e/results/`
5. **Kill preview server:** Confirm port is free

### Tool Mapping (Playwright MCP)

| Need | Tool |
|------|------|
| Navigate to page | `mcp__playwright__browser_navigate` |
| Find clickable refs | `browser_snapshot` → use returned `ref` in `browser_click` |
| Assert DOM/text/attrs | `browser_evaluate` (pure JS, returns JSON-able values) |
| Keyboard input | `browser_press_key` (`Tab`, `Escape`, `ArrowRight`, `Enter`) |
| Viewport changes | `browser_resize` (375×800, 640/768/1024/1280×800) |
| Type into fields | `browser_type` / `browser_fill_form` |
| Console hygiene | `browser_console_messages` |
| Network/lazy-load/pagefind | `browser_network_requests` (+ detail) |
| Intercept forms, emulate media, no-JS contexts | `browser_run_code_unsafe` (Playwright API: `page.route`, CDP `Emulation`) |
| Failure evidence | `browser_take_screenshot` → save under `tests/e2e/results/` |

### Result Format

Each test appends one JSON line:

```json
{
  "id": "H-09",
  "tier": "current",
  "status": "PASS|FAIL|GATED(Tn)|BLOCKED(env)",
  "duration_s": 12,
  "steps": [
    {"tool": "browser_evaluate", "ok": true},
    {"tool": "browser_click", "ok": true}
  ],
  "evidence": {
    "scrollLeftAfterNext": 728,
    "expectedDelta": 400
  },
  "screenshot": null
}
```

---

## Key Invariants Enforced

1. **Black-box only** — Never import from `src/`, never modify source files during test runs
2. **Production build is subject** — Always test `npm run preview` output (dist/), not `astro dev`
3. **Deterministic environment** — Port 7100, desktop 1280×800 default, mobile 375×800
4. **No external side effects** — Intercept all Formspree/Buttondown/Square submissions via `page.route()`
5. **Evidence on failure** — Screenshots + evaluated values for every FAIL/GATED-ANOMALY
6. **Server lifecycle discipline** — Kill preview at run end, confirm port free
7. **Canonical data is read** — Assertions track repo data files (gallery.yaml=63 images, not spec's stale 65)

---

## Discovery Mode Pattern

For planned tier suites (T5-T11), each test starts with a **gate probe**:

```js
// Example: T6 Gallery gate probe
({ 
  gated: !!document.querySelector('.stub-note') ||
          document.querySelectorAll('.gallery-grid img, [data-lightbox] img').length === 0 
})
```

**If `gated === true`:** Record `GATED(Tn)` status, skip all remaining tests in that suite  
**If `gated === false`:** Execute full test sequence

This allows pre-written tests to coexist with unbuilt features without causing false failures.

---

## Activation Workflow (When Future Tasks Land)

### When T5 (Blog) Lands:
1. Flip Suite B/S/R from planned to current
2. Delete gate probes from these suites
3. Re-run full test suite to confirm no regressions
4. Verify M-21 promo copy check with owner

### When T6 (Gallery) Lands:
1. Flip Suite G to current
2. Remove gallery gate probe
3. Test lightbox keyboard navigation, focus trap, lazy loading

### When T7 (Forms) Lands:
1. Flip Suite F to current
2. Delete W-07/W-08/W-09 "no form" assertions from suite 20
3. Test all three forms with interception (success/error paths)
4. Verify no-JS fallback works

### When T8 (Course) Lands:
1. Flip Suite C to current
2. Enable C-07 search integration test (requires T5 also active)
3. Test localStorage progress persistence

### When T10/T11 Land:
1. Enable deployment-level redirect verification (D-01…D-03)
2. Enable hardening tests (L-02…L-04)
3. Run weight audit and zero-404 validation

---

## Data Sources for Assertions

Before writing assertions, tests read these canonical data files:

- `src/data/site.yaml` — External links, contact info, endpoint configuration
- `src/data/stats.yaml` — Statistics values/labels (nested structure)
- `src/data/testimonials.yaml` — Testimonial content
- `src/data/gallery.yaml` — Image counts and metadata (63 gallery images + 16 carousel picks)
- Build spec sections §5/§6/§8/§9/§10/§11/§16 — Verbatim copy strings

**Important:** Gallery count is **63** (live reality per DECISIONS.md T2 entry), not the spec's stale 65. Tests read YAML so they never go stale.

---

## Known Issues & Notes

1. **DECISIONS item 1:** Home page has 4 accordions (not spec's 3) — live parity addition
2. **DECISIONS item 8:** Bridge icons are CSS backgrounds on `<span aria-hidden>`, not `<img>` elements
3. **DECISIONS item 13:** Global JS consolidated into one module — script budget is 2 on Home, 1 elsewhere
4. **Gallery alts:** All 63 gallery alts are auto-generated placeholders — owner to refine later
5. **Lesson bodies don't exist:** T8 builds from outline notes; owner may supply real content
6. **Q5/Q6 unresolved:** Privacy/Terms pages and resources download link status unknown

---

## Next Steps

### Immediate (Can Execute Now)
1. Run `npm run build` to verify site builds cleanly
2. Start preview server on port 7100
3. Execute current tier suites (N, M, H, W, A, P, X, L-01)
4. Record results and generate summary
5. Address any FAILs (real defects or test mismatches)

### Short Term (After T5 Lands)
1. Activate Suite B/S/R (blog/search/RSS)
2. Verify post ordering matches §9.1 table
3. Test Pagefind search integration
4. Validate RSS feed structure

### Medium Term (After T6/T7/T8 Land)
1. Activate remaining planned suites as tasks complete
2. Remove gate probes and "no form" assertions
3. Re-run full suite after each activation
4. Ensure no regressions introduced

### Long Term (T10/T11)
1. Enable deployment-level testing with live Cloudflare Pages URL
2. Run comprehensive weight audit and link crawl
3. Validate zero-404 against T2 inventory
4. Set up CI/CD integration for automated test runs (optional)

---

## Files Reference

| File | Purpose | Size |
|------|---------|------|
| `README.md` | Main documentation, execution guide, tool mapping | 4.4 KB |
| `helpers.md` | Canonical assertion snippets for all test patterns | 14.3 KB |
| `specs/00-global.md` | Suites N, M, A, P, X (current tier foundation) | 19.3 KB |
| `specs/10-home.md` | Suite H (home page with 8 sections) | 16.1 KB |
| `specs/20-about-info-waiver-resources.md` | Suite W (shell pages) | 12.0 KB |
| `specs/30-blog.md` | Suites B, S, R (T5 blog/search/RSS) | 15.0 KB |
| `specs/40-gallery.md` | Suite G (T6 gallery/lightbox) | 10.1 KB |
| `specs/50-forms.md` | Suite F (T7 forms/newsletter) | 18.1 KB |
| `specs/60-course.md` | Suite C (T8 course/lessons) | 13.2 KB |
| `specs/70-links-redirects.md` | Suites D, L (T10/T11 redirects/hardening) | 11.9 KB |
| `results/latest.md` | Pointer to most recent run summary | 5.3 KB |

**Total:** 136.4 KB of comprehensive test documentation

---

## Design Rationale

This architecture follows the principles outlined in `TEST-SUITE-DESIGN.md`:

1. **MCP-driven, not test-runner project** — Dependency allowlist forbids `@playwright/test`
2. **Specifications as data** — Each test case is a numbered procedure with copy-pasteable JS
3. **Results as artifacts** — Machine-readable JSONL + human summary markdown
4. **Two tiers** — Current (must pass) + Planned (discovery mode with gates)
5. **Black-box only** — Tests verify browser-visible contract, not implementation details

The agent acts as the test runner, executing tests through Playwright MCP tools against a real Chromium browser serving the production build. This provides regression protection now and a pre-written acceptance harness for every future task (T5-T11), without violating constraint C3 (no new runtime machinery).

---

## Verification Checklist

- [x] All 11 markdown files created successfully
- [x] Directory structure matches design specification §2.3
- [x] `.gitignore` updated to exclude result files
- [x] `DECISIONS.md` entry added documenting the implementation
- [x] No source code modified (black-box only)
- [x] No new dependencies added
- [x] Coverage traceability maintained (spec §5-§16 → test IDs)
- [x] Gate probes implemented for all planned tier suites
- [x] Assertion snippets provided in helpers.md
- [x] Execution guide documented in README.md

---

## Contact & Support

For questions about this test architecture:
- **Design rationale:** See `iaLabs/ia-labs-rebuild-docs/Option2/TEST-SUITE-DESIGN.md`
- **Implementation decisions:** See `ialabs-site/DECISIONS.md` (newest entry)
- **Current project status:** See `iaLabs/ia-labs-rebuild-docs/Option2/PROGRESS.md`
- **Build specification:** See `iaLabs/ia-labs-rebuild-docs/Option2/IA-LABS-Rebuild-Agent-Implementation-Spec.md`

**Test execution is agent-driven via Playwright MCP tools.** No additional setup required beyond having the Playwright MCP server available in the agent environment.