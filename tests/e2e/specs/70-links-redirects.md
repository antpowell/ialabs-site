# Suite 70 — Links & Redirects Tests (Planned Tier, Activates T10/T11)

**Tier:** planned (L-01 is current; D-01…D-03 and L-02…L-04 gated)  
**Suites:** D (Redirects), L (Link integrity / hardening)  
**Activating tasks:** T10 (redirect verification), T11 (hardening)  
**Preconditions:** Production build served on port 7100

---

## Overview

This suite covers two areas:

1. **Suite D — Redirects:** Verifies that retired WordPress URLs 301-redirect to their new locations. Deployment-level verification requires a real Cloudflare Pages deployment; locally we assert the `_redirects` file contains every required rule verbatim.
2. **Suite L — Link integrity & hardening:** Internal link crawl (L-01, current), then full weight audit and zero-404 verification (L-02…L-04, gated T11).

**Data sources:**
- `public/_redirects` — Full §12 redirect map already written in T1
- Build spec §12 — Redirect rules specification
- T2 crawled URL inventory (`originals/manifest/`) for D-03 comparison

---

## Suite D — Redirects (Activates T10)

### Gate Probe

**Check:** Is this a deployment-level test or local file check?

For local execution, we always run the file-check variant. Deployment-level 301 verification is gated until T10.

```js
// Local file check always runs; deployment check is gated
({ 
  localCheckAvailable: true,
  deploymentCheckGated: true  // Will be false when T10 lands with live preview URL
})
```

**If running locally:** Execute D-01…D-03 as file-content assertions against `public/_redirects`.  
**If T10 active with deployment:** Execute full 301 verification via HTTP requests.

---

### D-01: Retired LMS Redirects

**Preconditions:** Read `public/_redirects` file  
**Steps:**
1. Assert each retired LMS URL has a 301 rule pointing to `/courses/`:
   - `/dashboard/` → `/courses/`
   - `/student-registration/` → `/courses/`
   - `/instructor-registration/` → `/courses/`
   - `/cart/` → `/courses/`
   - `/checkout/` → `/courses/`
   - `/quests/` → `/courses/`
2. Assert specific quest redirect:
   - `/quests/stem-explorers-adventures-in-science-tech-math-more/` → `/courses/stem-explorers/`

**Implementation:** Terminal command to grep `_redirects`:

```bash
grep -E "/dashboard/|/student-registration/|/instructor-registration/|/cart/|/checkout/|/quests/" public/_redirects
```

**Expected rows in `_redirects`:**
```
/dashboard/ /courses/ 301
/student-registration/ /courses/ 301
/instructor-registration/ /courses/ 301
/cart/ /courses/ 301
/checkout/ /courses/ 301
/quests/ /courses/ 301
/quests/stem-explorers-adventures-in-science-tech-math-more/ /courses/stem-explorers/ 301
```

**Pass criteria:**
- All 7 retired LMS URLs have 301 rules
- Specific quest URL maps to correct course detail page
- No typos in source or target paths

---

### D-02: Posts + Archives Redirects

**Preconditions:** Read `public/_redirects` file  
**Steps:**
1. Assert all 8 root post URLs redirect to `/iavision/{slug}/`:
   - `/ia-labs-popsicle-fan-project-2025/` → `/iavision/ia-labs-popsicle-fan-project-2025/`
   - `/windy-sticky-fan-tastic/` → `/iavision/windy-sticky-fan-tastic/`
   - `/led-light-lab/` → `/iavision/led-light-lab/`
   - `/holiday-stem-challenge-roboart/` → `/iavision/holiday-stem-challenge-roboart/`
   - `/ia-labs-stem-day-challenge-may-18-2024/` → `/iavision/ia-labs-stem-day-challenge-may-18-2024/`
   - `/the-art-of-connection/` → `/iavision/the-art-of-connection/`
   - `/beyond-the-obstacle/` → `/iavision/beyond-the-obstacle/`
   - `/playful-pathways-the-symbiotic-relationship-between-fun-learning-and-child-development/` → `/iavision/playful-pathways-the-symbiotic-relationship-between-fun-learning-and-child-development/`
2. Assert category/author/tag archives redirect to `/iavision/`:
   - Any `/category/*`, `/author/*`, `/tag/*` pattern → `/iavision/`
3. Assert `/feed/` → `/feed.xml`

**Implementation:** Terminal command:

```bash
grep -E "^/" public/_redirects | grep -v "^/[a-z-]*/$" || echo "Check manual"
# Or more specifically:
grep "iavision" public/_redirects
grep "feed" public/_redirects
```

**Expected rows (examples):**
```
/ia-labs-popsicle-fan-project-2025/ /iavision/ia-labs-popsicle-fan-project-2025/ 301
/windy-sticky-fan-tastic/ /iavision/windy-sticky-fan-tastic/ 301
/feed/ /feed.xml 301
/category/* /iavision/ 301
/author/* /iavision/ 301
/tag/* /iavision/ 301
```

**Pass criteria:**
- All 8 post URLs have correct redirects
- Archive patterns covered (wildcard or explicit)
- Feed redirect present

---

### D-03: Inventory Diff (Zero Unexpected 404s)

**Preconditions:** T2 crawled URL inventory available  
**Steps:**
1. Read T2 extraction manifest (`originals/manifest/extraction-manifest.md` or similar)
2. Extract list of all URLs from old site
3. For each URL, verify it either:
   - Has a 301 redirect rule in `_redirects`, OR
   - Exists as a valid page in the new build
4. Assert zero unexpected 404s (URLs that neither redirect nor exist)

**Note:** This is the most comprehensive check. It requires cross-referencing the old site inventory against both the redirect map and the new page structure.

**Implementation:** This likely requires a script outside browser context:

```python
# Pseudocode for inventory diff
old_urls = load_t2_inventory()
redirect_rules = parse_redirects_file()
new_pages = list_built_pages()

for url in old_urls:
    if not has_redirect(url) and not exists_as_page(url):
        report_unexpected_404(url)
```

**Pass criteria:**
- Every URL from T2 inventory is accounted for (redirect or new page)
- Zero unexpected 404s
- Document any gaps found as result notes (not necessarily failures if intentional)

---

## Suite L — Link Integrity & Hardening

### L-01: Internal Link Crawl (CURRENT TIER)

**Preconditions:** Preview server running on port 7100  
**Steps:**
1. Start BFS crawl from `/`
2. Collect all same-origin links (`a[href^="/"]`) from rendered DOM
3. Visit each unique link, assert non-404 response
4. Asset links (`/assets/...`, `/_astro/...`) HEAD-checked for 200

**Expected today:** Exactly the 7 routes + `/info/` CTA targets

**Assertion snippet (collect links):**
```js
Array.from(document.querySelectorAll('a[href^="/"]'))
  .map(a => a.getAttribute('href'))
  .filter((v, i, arr) => arr.indexOf(v) === i) // dedupe
```

**Link validation (per link):**
```js
fetch(link).then(r => ({ status: r.status, url: link }))
```

**Asset check:**
```js
// For asset URLs like /assets/img/logo.webp
fetch(assetUrl, { method: 'HEAD' }).then(r => r.status)
```

**Pass criteria:**
- All internal links return non-404
- All assets return 200
- No broken links detected

---

### L-02: Redirects on Deploy (GATED T10)

**Status:** Gated until T10  
**Purpose:** Verify actual 301 responses from Cloudflare Pages deployment (not just file contents)

**When active:**
1. Use live preview URL (e.g., `https://xxx.pages.dev/`)
2. For each rule in `_redirects`, make HTTP request
3. Assert 301 status code
4. Assert Location header points to correct target
5. Follow redirect → assert target returns 200

**Implementation note:** Requires deployment URL from owner or CI/CD pipeline.

---

### L-03: Full Weight Audit (GATED T11)

**Status:** Gated until T11  
**Purpose:** Comprehensive performance budget enforcement across all pages

**When active:**
1. For each route, measure total page weight (HTML + CSS + JS + images)
2. Assert per-page initial payload < 500 KB (from PROGRESS.md budgets)
3. Assert total WebP ≤ 8 MB (already passing at 7.66 MB)
4. Assert hero.webp ≤ 250 KB (currently 29 KB)
5. Generate weight report with breakdown by asset type

**Tools:** Lighthouse or custom performance measurement via CDP

---

### L-04: Zero-404 vs T2 Inventory (GATED T11)

**Status:** Gated until T11  
**Purpose:** Final validation that no old-site URLs result in 404s after redirects

**When active:**
1. Take T2 crawled URL inventory
2. For each URL, make request to new deployment
3. Assert either:
   - 301 redirect (followed to 200), OR
   - Direct 200 response
4. Report any 404s as failures

**Note:** This overlaps with D-03 but runs against live deployment rather than local files.

---

## Discovery Mode Execution Pattern

For suite D and L-02…L-04:

1. **Check if gated task is active** (T10/T11)
2. **If gated:** Record `GATED(T10)` or `GATED(T11)` status, skip remaining tests
3. **If not gated:** Execute full test sequence

**For L-01 (current tier):** Always execute regardless of other gates.

**Example result entry for gated suite:**

```json
{
  "id": "D-01",
  "tier": "planned",
  "status": "GATED(T10)",
  "duration_s": 2,
  "steps": [
    {"tool": "browser_evaluate", "ok": true, "result": {"deploymentCheckGated": true}}
  ],
  "evidence": {
    "localFileCheck": "PASS (all rules present)",
    "deploymentCheck": "GATED until T10"
  },
  "screenshot": null
}
```

---

## Local File Check Pattern (Always Available)

Even when deployment checks are gated, always run local file assertions:

### Check _redirects File Contents

```bash
# Count total redirect rules
wc -l public/_redirects

# Verify specific patterns exist
grep -c "301" public/_redirects

# Check for required redirects
grep "/dashboard/" public/_redirects && echo "Found dashboard redirect"
grep "/feed/" public/_redirects && echo "Found feed redirect"
```

### Read File via Tool

Use `read_file` tool to load `public/_redirects` and parse in code:

```python
with open('public/_redirects', 'r') as f:
    content = f.read()
    
rules = [line.strip() for line in content.split('\n') if line.strip() and not line.startswith('#')]
print(f"Total redirect rules: {len(rules)}")
```

---

## Activation Checklist (When T10/T11 Land)

### For T10 (Redirects):

- [ ] Cloudflare Pages deployment configured with `_redirects` support
- [ ] Live preview URL available for testing
- [ ] All §12 redirect rules verified working on deployment
- [ ] 301 status codes confirmed via HTTP requests
- [ ] Location headers point to correct targets
- [ ] Target pages return 200 after redirect

### For T11 (Hardening):

- [ ] Lighthouse/axe integration complete
- [ ] Weight audit tooling configured
- [ ] Performance budgets enforced in CI
- [ ] Zero-404 validation against T2 inventory passing
- [ ] Console error monitoring active
- [ ] Link crawl automation running

After activation:
- Remove gate probes from these suites
- Move to current tier execution order
- Re-run full test suite to confirm no regressions

---

## Known Issues & Notes

1. **`_redirects` already written:** T1 created the full §12 redirect map — local file checks should pass now
2. **Deployment-level testing:** Requires actual Cloudflare Pages deployment (not available locally)
3. **Wildcard redirects:** Some rules may use wildcards (`/category/*`) — verify syntax matches Cloudflare Pages requirements
4. **T2 inventory access:** May require filesystem access to `originals/manifest/` directory
5. **Weight budgets:** Current status is PASS (7.66 MB ≤ 8 MB) but needs continuous monitoring

---

## Pass/Fail Summary Format

Same as current tier tests:

```json
{
  "id": "D-01",
  "tier": "planned",
  "status": "PASS|FAIL|GATED(T10)",
  "duration_s": 5,
  "steps": [
    {"tool": "terminal", "ok": true},
    {"tool": "browser_evaluate", "ok": true}
  ],
  "evidence": {
    "localFileCheck": "All 7 LMS redirects present",
    "deploymentCheck": "GATED"
  },
  "screenshot": null
}
```

On FAIL after gate passes: capture screenshot and detailed evidence.  
On GATED: no screenshot needed (expected state).

---

## Integration with Other Suites

- **Suite X (X-05):** Headers/CSP verification complements redirect testing
- **Suite B (B-06):** RSS feed redirect (`/feed/` → `/feed.xml`) tested here and in blog suite
- **Suite C (C-06):** No-accounts check cross-references retired LMS redirects

Ensure consistency across suites when activating T10/T11.