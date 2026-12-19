# Suite 00 — Global Tests (Current Tier)

**Tier:** current  
**Suites:** N (Navigation), M (Metadata), A (Accessibility), P (Performance), X (Infrastructure)  
**Base URL:** http://localhost:7100  
**Routes tested:** `/`, `/about/`, `/iavision/`, `/info/`, `/photo-gallery/`, `/liability-waiver/`, `/resources/`

---

## Suite N — Navigation, Header, Footer

### N-01: Routes Resolve
**Preconditions:** Preview server running on port 7100  
**Steps:**
1. Navigate to each route in order
2. Assert `document.title` is non-empty
3. Assert exactly one `<h1>` element exists
4. Verify HTTP 200 status via fetch HEAD

**Expected values:**
- All routes return 200
- Each page has unique title and single H1

```js
// Per route: verify basic structure
(() => {
  const h1s = document.querySelectorAll('h1');
  
  return {
    title: document.title,
    hasTitle: document.title.length > 0,
    h1Count: h1s.length,
    path: location.pathname
  };
})()
```

### N-02: Nav Completeness & Order
**Preconditions:** On Home page (`/`)  
**Steps:**
1. Extract all nav link texts and hrefs
2. Compare to expected order
3. Verify identical header on at least 2 other routes

**Expected:**
```js
[
  { text: "HOME", href: "/" },
  { text: "ABOUT", href: "/about/" },
  { text: "IAVISION", href: "/iavision/" },
  { text: "INFORMATION", href: "/info/" },
  { text: "PHOTO GALLERY", href: "/photo-gallery/" },
  { text: "LIABILITY WAIVER", href: "/liability-waiver/" },
  { text: "RESOURCES", href: "/resources/" }
]
```

**Assertion snippet:**
```js
Array.from(document.querySelectorAll('.primary-nav ul a'))
  .map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href') }))
```

### N-03: aria-current Page Marking
**Preconditions:** On each route  
**Steps:**
1. Find element with `aria-current="page"`
2. Assert exactly one exists per page
3. Verify it matches current route

**Expected:** Exactly one nav item marked as current on every page

```js
(() => {
  const current = document.querySelector('.primary-nav a[aria-current="page"]');
  
  return {
    found: !!current,
    text: current?.textContent.trim(),
    href: current?.getAttribute('href'),
    count: document.querySelectorAll('.primary-nav a[aria-current="page"]').length
  };
})()
```

### N-04: Nav Routing
**Preconditions:** On Home page  
**Steps:**
1. Click each nav link sequentially
2. Assert URL path changes to expected value
3. Assert `aria-current` follows navigation
4. Return via logo click (`.site-logo`)

**Note:** Use `browser_snapshot` → get ref → `browser_click` for each link

### N-05: Social Links Validation
**Preconditions:** Any route  
**Steps:**
1. Collect header social links
2. Collect footer social links
3. Verify exact URLs match spec (especially Threads = threads.com/@ialabstx, NOT threads.net)
4. Assert all have `target="_blank"`, `rel="noopener"`, and `aria-label`

**Expected URLs:**
- Facebook: `https://facebook.com/share/24jhc6j3w9XQBN7e/?mibexid=hu50lx`
- Instagram: `https://instagram.com/ialabstx`
- Threads: `https://www.threads.com/@ialabstx` (C-2 fix)
- YouTube: `https://youtube.com/@ialabstx`

```js
(() => {
  const headerSocials = Array.from(document.querySelectorAll('header-socials a, .header-socials a'))
    .map(a => ({ href: a.href, target: a.target, rel: a.rel, ariaLabel: a.getAttribute('aria-label') }));
  
  const footerSocials = Array.from(document.querySelectorAll('footer-socials a, .footer-socials a'))
    .map(a => ({ href: a.href, target: a.target, rel: a.rel, ariaLabel: a.getAttribute('aria-label') }));
  
  return { headerSocials, footerSocials };
})()
```

**Additional check:** No `threads.net` string anywhere in page HTML

### N-06: Footer Contact Information
**Preconditions:** Any route  
**Steps:**
1. Extract address text from `.footer-contact`
2. Verify mailto link href
3. Verify tel link href and visible text

**Expected:**
- Address: `3100 Cleburne Ave, Houston, TX 77004`
- Mailto: `Invisionautomation@outlook.com`
- Tel href: `tel:8322657564`
- Tel text: `(832)-265-7564`

```js
(() => {
  const address = document.querySelector('address.footer-contact');
  const mailto = document.querySelector('a[href^="mailto:"]');
  const tel = document.querySelector('a[href^="tel:"]');
  
  return {
    addressText: address?.textContent.trim(),
    mailtoHref: mailto?.href,
    telHref: tel?.href,
    telText: tel?.textContent.trim()
  };
})()
```

### N-07: Footer Nav Repeat
**Preconditions:** Any route  
**Steps:**
1. Extract footer nav links
2. Compare href list to N-02 expected list

```js
Array.from(document.querySelectorAll('.footer-nav a'))
  .map(a => a.getAttribute('href'))
```

### N-08: Copyright Year
**Preconditions:** Any route  
**Steps:**
1. Read `#footer-year` textContent
2. Compare to current year string
3. Verify footer bar contains full copyright text

**Expected format:** `Copyright © {year} IA LABS. All Rights Reserved.`

```js
(() => {
  const yearEl = document.querySelector('#footer-year');
  const footerBar = document.querySelector('.footer-bar, footer .copyright');
  
  return {
    yearText: yearEl?.textContent.trim(),
    currentYear: new Date().getFullYear().toString(),
    footerBarText: footerBar?.textContent.trim()
  };
})()
```

### N-09: Newsletter Conditional (Default Env)
**Preconditions:** No `PUBLIC_BUTTONDOWN_USER` env var set  
**Steps:**
1. Check for `.newsletter-form` on every route
2. Assert absent from DOM

**Note:** Enabled case covered by X-04/F-11 when T7/T9 lands

### N-10: Hamburger Menu (Mobile ≤768px)
**Preconditions:** Resize viewport to 375×800  
**Steps:**
1. Navigate to any route
2. Assert `.nav-toggle` is visible
3. Initial state: `aria-expanded="false"`
4. Click toggle → assert `aria-expanded="true"` and `#primary-nav` has class `open`
5. Click a nav item → verify navigation occurs
6. Re-open toggle → click again → collapses

**Restore:** Set viewport back to 1280×800 after test

```js
(() => {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('#primary-nav');
  
  return {
    toggleVisible: toggle && getComputedStyle(toggle).display !== 'none',
    initialExpanded: toggle?.getAttribute('aria-expanded'),
    hasOpenClass: nav?.classList.contains('open')
  };
})()
```

### N-11: Keyboard Navigation
**Preconditions:** Desktop viewport (1280×800)  
**Steps:**
1. Start from top of page
2. Press Tab repeatedly
3. Assert focus sequence reaches: logo → nav links → socials
4. Verify focused element is visible (no focus traps)

**Mobile variant:** Hamburger operable via Enter/Space keys

---

## Suite M — Metadata & SEO

### Expected Title Map

| Route | Title |
|-------|-------|
| `/` | `IA LABS – Veteran-Led STEAM Education in Houston` |
| `/about/` | `About – IA LABS` |
| `/iavision/` | `IAVision – IA LABS` |
| `/info/` | `Register – IA LABS` |
| `/liability-waiver/` | `LIABILITY WAIVER` |
| `/resources/` | `Resources – IA LABS` |
| `/photo-gallery/` | `Photo Gallery – IA LABS` |
| unknown URL | `Page not found – IA LABS` |

**Note:** En dash (`–`) U+2013 where shown above

### M-01: Page Titles
**Preconditions:** Each route  
**Steps:**
1. Navigate to each route
2. Assert `document.title` matches expected map exactly

```js
document.title
```

### M-02: Canonical URLs
**Preconditions:** Each route  
**Steps:**
1. Find `link[rel="canonical"]` element
2. Assert href equals `https://ialabshtx.org{pathname}`

```js
(() => {
  const canonical = document.querySelector('link[rel="canonical"]');
  
  return {
    href: canonical?.href,
    expected: `https://ialabshtx.org${location.pathname}`
  };
})()
```

### M-03: Open Graph Tags
**Preconditions:** Home + About pages primarily  
**Steps:**
1. Extract OG meta tags
2. Verify required properties present
3. Assert values match expectations

**Required OG tags:**
- `og:site_name` = `IA LABS`
- `og:title` = page title
- `og:type` = `website`
- `og:url` = canonical URL
- `og:description` / `meta[name=description]` (Home + About)

**Home description:** Must match hero paragraph from §8.1

```js
(() => {
  const getMeta = (property) => document.querySelector(`meta[property="${property}"]`)?.content;
  
  return {
    siteName: getMeta('og:site_name'),
    title: getMeta('og:title'),
    type: getMeta('og:type'),
    url: getMeta('og:url'),
    description: getMeta('og:description') || document.querySelector('meta[name="description"]')?.content
  };
})()
```

### M-04: Viewport and Language
**Preconditions:** Any route  
**Steps:**
1. Assert `html[lang="en"]`
2. Verify viewport meta tag present

```js
(() => {
  const viewport = document.querySelector('meta[name="viewport"]');
  
  return {
    lang: document.documentElement.lang,
    hasViewport: !!viewport,
    viewportContent: viewport?.content
  };
})()
```

### M-05: Static SEO Files
**Preconditions:** Preview server running  
**Steps:**
1. Fetch `/robots.txt` → assert 200 + contains `Sitemap:`
2. Fetch `/sitemap-index.xml` → assert 200
3. Fetch `/favicon.svg` → assert 200

```js
Promise.all([
  fetch('/robots.txt').then(r => ({ status: r.status, text: r.text() })),
  fetch('/sitemap-index.xml').then(r => ({ status: r.status })),
  fetch('/favicon.svg').then(r => ({ status: r.status }))
]).then(([robots, sitemap, favicon]) => {
  return robots.text().then(text => ({
    robots: { status: robots.status, hasSitemap: text.includes('Sitemap:') },
    sitemap: { status: sitemap.status },
    favicon: { status: favicon.status }
  }));
})
```

---

## Suite A — Accessibility & Progressive Enhancement

### A-01: Image Alt Coverage
**Preconditions:** Each route  
**Steps:**
1. Collect all `<img>` elements
2. Filter those without non-empty alt attribute
3. Assert zero images missing alt text

**Exempt:** None (all images must have meaningful alt)

```js
Array.from(document.images)
  .filter(i => !i.alt || !i.alt.trim())
  .map(i => ({ src: i.src, alt: i.alt }))
```

### A-02: No-JS Resilience
**Preconditions:** Fresh browser context with JavaScript disabled  
**Steps:**
1. Create new context via CDP `Emulation.setScriptExecutionDisabled` or Playwright API
2. Navigate to each route
3. Assert all routes render H1 + main copy
4. Verify accordions open/close (native `<details>` needs no JS)
5. Assert carousel track scrollable and keyboard-reachable
6. Footer year shows build-time year (4-digit assertion)

**Implementation:** Use `browser_run_code_unsafe` to create context with `javaScriptEnabled: false`

```js
// Pattern for creating no-JS context
const context = await browser.newContext({ javaScriptEnabled: false });
const page = await context.newPage();
await page.goto('http://localhost:7100/');

// Extract content for assertions
const html = await page.content();
const h1Text = await page.locator('h1').textContent();

await context.close();
```

### A-03: Landmark and Heading Sanity
**Preconditions:** Each route  
**Steps:**
1. Assert exactly one `main#main` element
2. Assert exactly one `<h1>` per page
3. Verify header contains `nav[aria-label="Primary"]`

```js
(() => {
  const mains = document.querySelectorAll('main#main');
  const h1s = document.querySelectorAll('h1');
  const nav = document.querySelector('header nav[aria-label="Primary"]');
  
  return {
    mainCount: mains.length,
    h1Count: h1s.length,
    hasPrimaryNav: !!nav
  };
})()
```

### A-04: Contrast Spot Checks
**Preconditions:** Any route with buttons  
**Steps:**
1. Compute styles for `.btn` elements
2. Verify white text on `rgb(24,122,69)` (#187a45) background
3. Check `.band-navy .btn-outline`: white text/border, transparent background

**Contrast ratio requirement:** ≥ 4.5:1 (WCAG AA)

```js
(() => {
  const btn = document.querySelector('.btn');
  const navyBtn = document.querySelector('.band-navy .btn-outline');
  
  if (!btn) return { error: 'No .btn found' };
  
  const btnStyle = getComputedStyle(btn);
  const navyStyle = navyBtn ? getComputedStyle(navyBtn) : null;
  
  return {
    btnColor: btnStyle.color,
    btnBg: btnStyle.backgroundColor,
    navyBtnColor: navyStyle?.color,
    navyBtnBorder: navyStyle?.borderColor,
    navyBtnBg: navyStyle?.backgroundColor
  };
})()
```

**Note:** Numeric contrast ratio calculation belongs in helper; assert ≥ 4.5

### A-05: Focus Visibility
**Preconditions:** Desktop viewport  
**Steps:**
1. Tab to a nav link and a `.btn` element
2. Check computed `outline` or `box-shadow` on `:focus-visible`
3. Record actual indicator; FAIL only if no visible indicator

```js
(() => {
  // Focus first interactive element
  const firstLink = document.querySelector('a, button');
  firstLink?.focus();
  
  const style = getComputedStyle(firstLink);
  
  return {
    outline: style.outline,
    boxShadow: style.boxShadow,
    hasVisibleIndicator: style.outline !== 'none' || style.boxShadow !== 'none'
  };
})()
```

---

## Suite P — Performance & Hygiene

### P-01: Script Budget
**Preconditions:** Production build (not dev mode)  
**Steps:**
1. Count `document.scripts` on Home page
2. Assert exactly 2 scripts (base module + carousel module)
3. On all other routes: assert exactly 1 script

**Note:** CF beacon unset by default; dev mode injects extra scripts that would false-positive

```js
(() => {
  const scripts = Array.from(document.scripts);
  
  return {
    count: scripts.length,
    srcs: scripts.map(s => s.src || 'inline')
  };
})()
```

**Threshold:** Home ≤ 2, others ≤ 1

### P-02: Console Errors
**Preconditions:** Full navigation pass completed  
**Steps:**
1. Navigate through all 8 routes
2. Interact with carousel/accordions
3. Check `browser_console_messages` for zero `error` entries

**Note:** Favicon 404s etc. are real bugs — fix, don't ignore

### P-03: HTML Weight
**Preconditions:** Each route  
**Steps:**
1. Fetch page HTML via fetch API
2. Assert text length < 50 KB (51200 bytes)

**Expected:** Home largest (~20 KB), others smaller

```js
fetch(location.href)
  .then(r => r.text())
  .then(t => ({ bytes: t.length, pass: t.length < 51200 }))
```

### P-04: Lazy Image Coverage
**Preconditions:** Home page initially loaded  
**Steps:**
1. Assert all below-fold images have `loading="lazy"`
2. Hero/header logo exempt from lazy requirement
3. Network-level verification: carousel slide requests shouldn't all fire on load

```js
(() => {
  const imgs = Array.from(document.images);
  const belowFold = imgs.filter(img => {
    const rect = img.getBoundingClientRect();
    return rect.top > window.innerHeight;
  });
  
  return {
    totalImgs: imgs.length,
    lazyCount: imgs.filter(i => i.loading === 'lazy').length,
    belowFoldLazyCoverage: belowFold.filter(i => i.loading === 'lazy').length / belowFold.length || 1
  };
})()
```

**Network check:** After initial Home load, `browser_network_requests` shows ≤ few slide images; after scrolling carousel, more load.

### P-05: Font Loading
**Preconditions:** Any route  
**Steps:**
1. Verify `@font-face` for Albert Sans served from `/assets/fonts/albert-sans.woff2`
2. Assert request observed with 200 status
3. Check CSS has `font-display: swap`
4. Verify fallback stack declared

**Note:** Single variable woff2 file (weights 100–900) per DECISIONS.md

---

## Suite X — Infrastructure (Current Portions of T9)

### X-01: 404 Handling
**Preconditions:** Preview server running  
**Steps:**
1. Navigate to `/this-page-does-not-exist/`
2. Assert renders "Page not found" H1
3. Verify title per M-01 map (`Page not found – IA LABS`)
4. Assert Home + IAVision buttons work
5. Verify status 404 via fetch HEAD

### X-02: Comments Flag OFF (Future-proof)
**Preconditions:** Current state (posts don't exist yet)  
**Steps:**
1. Search all page HTML for `giscus` string
2. Assert zero occurrences

**Note:** Assertion extends to post pages in B-07 when T5 lands

```js
document.documentElement.outerHTML.includes('giscus')
```

### X-03: Analytics Conditional (Default)
**Preconditions:** `PUBLIC_CF_BEACON` unset  
**Steps:**
1. Search page HTML for `cloudflareinsights.com` script
2. Assert absent

**Note:** Enabled-path check is deployment-level, X-05 gated T9

```js
document.documentElement.outerHTML.includes('cloudflareinsights.com')
```

### X-04: Reserved (Newsletter Enabled Path)
**Status:** Gated until T7/T9  
**Purpose:** Test newsletter form appearance when `PUBLIC_BUTTONDOWN_USER` is set

### X-05: Reserved (Headers/CSP Verification)
**Status:** Gated until T9/T10  
**Purpose:** Verify `_headers` file contents locally (CSP, nosniff, Referrer-Policy, cache rules)

**Local check:** Read `public/_headers` via filesystem, not MCP

---

## Suite L — Link Integrity (Current Portion)

### L-01: Internal Link Crawl
**Preconditions:** Preview server running  
**Steps:**
1. BFS from `/` over same-origin links found in rendered DOM
2. Collect all `a[href^="/"]` links
3. Visit each link, assert non-404 response
4. Asset links (`/assets/...`, `/_astro/...`) HEAD-checked for 200

**Expected today:** Exactly the 7 routes + `/info/` CTA targets

```js
// Collect internal links
Array.from(document.querySelectorAll('a[href^="/"]'))
  .map(a => a.getAttribute('href'))
  .filter((v, i, arr) => arr.indexOf(v) === i) // dedupe
```

### L-02…L-04: Gated
**Status:** T10/T11  
- L-02: Redirects on deploy verification
- L-03: Full weight audit
- L-04: Zero-404 vs T2 inventory comparison

---

## Execution Order

Run suites in this order for current tier:

1. **N** (Navigation) — establishes baseline routing
2. **M** (Metadata) — SEO foundation
3. **H** (Home) — most complex page, catches layout issues early
4. **W** (About/Info/Waiver/Resources) — shell pages
5. **A** (Accessibility) — cross-cutting concerns
6. **P** (Performance) — budget enforcement
7. **X** (Infrastructure) — config validation
8. **L-01** (Link integrity) — final sweep

After current tier passes, execute planned suites in discovery mode (expect GATED everywhere except R-01/D-02 local file checks and X-02).

---

## Failure Handling

On FAIL:
1. Capture screenshot via `browser_take_screenshot`
2. Save to `tests/e2e/results/RUN-<timestamp>/screenshot-{test-id}.png`
3. Record evaluated values in evidence field
4. Do NOT patch source code as part of test run unless user explicitly asks
5. If test is wrong (intentional DECISIONS delta), correct test and cite the item

On GATED:
1. Record `GATED(Tn)` status with activating task ID
2. Skip remaining steps for that suite
3. Never mark as FAIL

---

## Environment Requirements

- **Port:** 7100 (fixed per PROGRESS.md contract)
- **Viewports:** 
  - Desktop: 1280×800 (default)
  - Mobile: 375×800
  - Breakpoint testing: 640, 768, 1024, 1280
- **Build:** Must use `npm run preview` output (dist/), never `astro dev`
- **Server lifecycle:** Start before run, kill at end, confirm port free

---

## Data Sources

Assertions must read from repo data files, not hardcoded values:

- `src/data/site.yaml` — external links, contact info
- `src/data/stats.yaml` — statistics values/labels
- `src/data/testimonials.yaml` — testimonial content
- `src/data/gallery.yaml` — image counts and metadata (63 images)
- Build spec sections §5/§6/§8/§9/§10/§11/§16 — verbatim copy strings

**Drift note:** Gallery count is 63 (live reality), not spec's stale 65. Log drift as result note, not test failure.