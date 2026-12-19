# IA LABS E2E Test Suite

Black-box end-to-end testing via Playwright MCP tools. No new dependencies required.

## Overview

This test suite verifies the browser-visible contract of the IA LABS site through two tiers:

- **Current tier**: Tests that MUST pass on every run today (T1-T4 features)
- **Planned tier**: Pre-written tests for future tasks (T5-T11), executed in discovery mode

## Running Tests

### Prerequisites

```bash
cd "C:/Engineering/ai_sites/ia_labs_platform_move+redesign/ialabs-site"
npm run build  # Must be green; aborts test run otherwise
```

### Execution Lifecycle

1. Read `DECISIONS.md` and `PROGRESS.md` for current state
2. Build the site: `npm run build`
3. Start preview server: `npm run preview -- --port 7100` (background)
4. Wait for http://localhost:7100/ to return 200
5. Execute test suites in order: N → M → H → W → A → P → X → L(current) → [gated suites]
6. Write results to `tests/e2e/results/RUN-<timestamp>.jsonl` + summary `.md`
7. Kill preview server; confirm port is free

### Test Tiers

**Current (must pass):**
- Suite N: Navigation, header, footer
- Suite M: Metadata & SEO  
- Suite H: Home page
- Suite W: About/Info/Waiver/Resources shells
- Suite A: Accessibility & progressive enhancement
- Suite P: Performance & hygiene
- Suite X: Infrastructure (current portions)
- Suite L: Link integrity (L-01 only)

**Planned (discovery mode):**
- Suite B: Blog (activates T5)
- Suite S: Search (activates T5)
- Suite R: RSS redirect (activates T10 locally)
- Suite G: Gallery & Lightbox (activates T6)
- Suite F: Forms (activates T7)
- Suite C: Course (activates T8)
- Suite D: Redirects (activates T10)

## Results Format

Each test appends one JSON line per execution:

```json
{
  "id": "H-09",
  "tier": "current", 
  "status": "PASS|FAIL|GATED(Tn)|BLOCKED(env)",
  "duration_s": 12,
  "steps": [{"tool": "browser_evaluate", "ok": true}],
  "evidence": {"scrollLeftAfterNext": 728},
  "screenshot": null
}
```

Summary markdown includes:
- Totals table (pass/fail/gated counts)
- FAIL list with screenshots + repro steps
- GATED list with activating tasks
- Environment info (build hash, viewport, date)

## Test Specifications

All test cases are documented in `specs/`:

- `00-global.md` — Suites N, M, A, P, X (current)
- `10-home.md` — Suite H (current) including:
  - H-09a: Carousel aspect ratio constraint (3:2 uniform dimensions, object-fit cover)
  - H-09b: Carousel wrap-around navigation (prev/next wraps at both ends)
  - H-09c: Carousel auto-rotation (5s interval, pause on hover, resume on leave)
- `20-about-info-waiver-resources.md` — Suite W (current)
- `30-blog.md` — Suites B, S, R (T5)
- `40-gallery.md` — Suite G (T6)
- `50-forms.md` — Suite F (T7)
- `60-course.md` — Suite C (T8)
- `70-links-redirects.md` — Suites D, L (T10/T11)

Helpers and assertion snippets: `helpers.md`

## Invariants

1. **Black-box only**: Never import from `src/`, never modify source files
2. **Production build is subject**: Always test `npm run preview`, not `astro dev`
3. **Deterministic environment**: Port 7100, desktop 1280×800 default, mobile 375×800
4. **No external side effects**: Never submit real forms to Formspree/Buttondown/Square
5. **Evidence on failure**: Every FAIL stores screenshot + evaluated values
6. **Server lifecycle discipline**: Kill preview at run end
7. **Canonical data is read**: Assertions track repo data files, not hardcoded values

## MCP Tool Mapping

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

## Maintenance Rules

- When T5/T6/T7/T8 lands, flip matching suites from planned to current
- Delete W-07/W-08/W-09 "no form" assertions at T7 activation
- New feature ⇒ new suite in catalog first (design-before-test)
- Gallery/post counts come from repo data files (63 gallery images, 8 posts), not spec numbers

## Latest Run

See `results/latest.md` for the most recent test execution summary.