# Suite 30 — Blog Tests (Planned Tier, Activates T5)

**Tier:** planned  
**Suites:** B (Blog), S (Search), R (RSS redirect)  
**Activating task:** T5  
**Gate probe:** `/iavision/` has no `.stub-note` AND lists post cards  
**Preconditions:** Production build served on port 7100

---

## Overview

These tests are written now but execute in **discovery mode**: if the prerequisite feature is absent (stub-note present / route 404 / component missing), record `GATED(T5)` and skip remaining steps. Once T5 lands, flip these suites to `current`.

**Data sources:**
- `src/content/posts/` — 8 migrated Markdown posts with §9.1 frontmatter
- Build spec §9.1 — Post list table with dates and slugs
- Build spec §8.3 — IAVision index page content
- DECISIONS.md for any live-vs-spec deltas

---

## Suite B — Blog Index & Posts

### Gate Probe (Run First)

**Check:** Is `/iavision/` ready or still a stub?

```js
({ 
  gated: !!document.querySelector('.stub-note') || 
          document.querySelectorAll('.post-card, [data-post]').length === 0 
})
```

**If `gated === true`:** Record `GATED(T5)` for entire suite B, skip all remaining tests.  
**If `gated === false`:** Proceed with B-01 through B-08.

---

### B-01: Index Content

**Preconditions:** Navigate to `/iavision/` (gate passed)  
**Steps:**
1. Verify intro paragraph matches §8.3 item 1 VERBATIM
2. Find Marie Curie pull-quote
3. Locate promo band with text `iA LABS STEM Hub: Play • Learn • Explore`
4. Verify button text `START LEARNING TODAY!` or `Start Learning Free`
5. Assert button href points to `/courses/`

**Note:** M-21 check — verify promo copy matches live site (owner verification note in DECISIONS)

**Assertion snippet:**
```js
(() => {
  const intro = document.querySelector('.intro, main > p');
  const quote = document.querySelector('blockquote, .pull-quote');
  const promoBand = Array.from(document.querySelectorAll('section'))
    .find(s => s.textContent.includes('STEM Hub'));
  const ctaBtn = promoBand?.querySelector('a.btn, button');
  
  return {
    introText: intro?.textContent.trim(),
    quoteText: quote?.textContent.trim(),
    hasPromoBand: !!promoBand,
    promoText: promoBand?.textContent.includes('iA LABS STEM Hub'),
    ctaButtonText: ctaBtn?.textContent.trim(),
    ctaButtonHref: ctaBtn?.href
  };
})()
```

**Pass criteria:**
- Intro matches spec verbatim
- Pull-quote present
- Promo band exists with correct text
- CTA button routes to `/courses/`

---

### B-02: Post List (Newest-First Ordering)

**Preconditions:** On `/iavision/` index  
**Steps:**
1. Count post cards (expect exactly 8)
2. Extract titles, dates, categories from each card
3. Verify newest-first ordering by frontmatter date
4. Assert date format is `March 28, 2025` style
5. Check each card has: title, date, category chip, excerpt, `Written by ialabs1`, thumbnail with alt

**Expected order (from §9.1 table):**
1. popsicle-fan (2025-03-28)
2. windy-sticky / led-light-lab (2025-02-08) — tie, check secondary sort
3. roboart (2024-12-20)
4. stem-day (2024-05-14)
5. art-of-connection (2024-03-15)
6. beyond-the-obstacle (2024-02-15)
7. playful-pathways (2024-01-15)

**Data source:** Read `src/content/posts/*.md` frontmatter for actual dates/slugs

**Assertion snippet:**
```js
(() => {
  const cards = Array.from(document.querySelectorAll('.post-card, [data-post]'));
  
  return {
    count: cards.length,
    posts: cards.map(card => ({
      title: card.querySelector('h2, h3')?.textContent.trim(),
      dateText: card.querySelector('time, .date')?.textContent.trim(),
      category: card.querySelector('.category, [data-category]')?.textContent.trim(),
      excerpt: card.querySelector('.excerpt, p')?.textContent.trim().substring(0, 100),
      author: card.textContent.includes('Written by ialabs1'),
      hasThumbnail: !!card.querySelector('img'),
      thumbnailAlt: card.querySelector('img')?.alt
    }))
  };
})()
```

**Pass criteria:**
- Exactly 8 post cards
- Dates in correct format and order (newest first)
- All required fields present per card
- Thumbnails have non-empty alt text

---

### B-03: Post Pages Resolution

**Preconditions:** Gate passed  
**Steps:**
1. For each of 8 slugs from §9.1, navigate to `/iavision/{slug}/`
2. Assert page resolves (non-404)
3. Verify H1 = exact post title
4. Check category chip present
5. Validate hero image exists
6. Confirm body renders (materials lists + numbered steps on tutorial posts)
7. Test prev/next navigation links traverse full chain without dead ends

**Slugs to test:**
- `ia-labs-popsicle-fan-project-2025`
- `windy-sticky-fan-tastic`
- `led-light-lab`
- `holiday-stem-challenge-roboart`
- `ia-labs-stem-day-challenge-may-18-2024`
- `the-art-of-connection`
- `beyond-the-obstacle`
- `playful-pathways-the-symbiotic-relationship-between-fun-learning-and-child-development`

**Assertion snippet (per post):**
```js
(() => {
  const h1 = document.querySelector('h1');
  const categoryChip = document.querySelector('.category, [data-category]');
  const heroImg = document.querySelector('.hero img, article img:first-of-type');
  const prevLink = document.querySelector('a[rel="prev"], .prev-post');
  const nextLink = document.querySelector('a[rel="next"], .next-post');
  
  return {
    path: location.pathname,
    h1Text: h1?.textContent.trim(),
    hasCategoryChip: !!categoryChip,
    hasHeroImage: !!heroImg,
    heroImgAlt: heroImg?.alt,
    hasPrevLink: !!prevLink,
    hasNextLink: !!nextLink
  };
})()
```

**Pass criteria:**
- All 8 slugs resolve at `/iavision/{slug}/`
- Each page has H1 matching title exactly
- Category chip and hero image present
- Prev/next links form complete chain (no dead ends except first/last)

---

### B-04: Post SEO Metadata

**Preconditions:** On any post page  
**Steps:**
1. Verify `<title>` includes post title
2. Check meta description present
3. Validate OG tags (og:title, og:description, og:url)
4. Assert canonical URL correct

**Assertion snippet:**
```js
(() => {
  const getMeta = (property) => document.querySelector(`meta[property="${property}"]`)?.content;
  
  return {
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.content,
    ogTitle: getMeta('og:title'),
    ogDescription: getMeta('og:description'),
    ogUrl: getMeta('og:url'),
    canonical: document.querySelector('link[rel="canonical"]')?.href
  };
})()
```

**Pass criteria:**
- Title contains post title
- Description present and relevant
- All OG tags populated correctly
- Canonical URL matches current path

---

### B-05: Sidebar Content

**Preconditions:** On `/iavision/` index or any post page with sidebar  
**Steps:**
1. Find subscribe block → verify text matches §8.3 item 5 VERBATIM
2. Check `Contact` link href = `/info/`
3. Assert Privacy/Terms links absent unless owner supplied pages (Q5 unresolved)

**Note:** Q5 status check — read DECISIONS.md for any updates on Privacy/Terms pages

**Assertion snippet:**
```js
(() => {
  const sidebar = document.querySelector('.sidebar, aside');
  const subscribeBlock = sidebar?.querySelector('.subscribe, .newsletter');
  const contactLink = sidebar?.querySelector('a[href="/info/"]');
  const privacyLink = sidebar?.querySelector('a[href*="privacy"]');
  const termsLink = sidebar?.querySelector('a[href*="terms"]');
  
  return {
    hasSidebar: !!sidebar,
    subscribeText: subscribeBlock?.textContent.trim(),
    hasContactLink: !!contactLink,
    hasPrivacyLink: !!privacyLink,
    hasTermsLink: !!termsLink
  };
})()
```

**Pass criteria:**
- Subscribe block present with verbatim text
- Contact link routes to `/info/`
- Privacy/Terms links absent (unless DECISIONS indicates otherwise)

---

### B-06: RSS Feed

**Preconditions:** Preview server running  
**Steps:**
1. Fetch `/feed.xml` → assert 200 status
2. Verify Content-Type header is XML
3. Parse as RSS 2.0 format
4. Count `<item>` elements (expect 8)
5. Validate each item has: title, link, pubDate, description
6. Assert links match post URLs

**Assertion snippet:**
```js
fetch('/feed.xml')
  .then(r => ({ status: r.status, contentType: r.headers.get('content-type'), text: r.text() }))
  .then(async ({ status, contentType, text }) => {
    const xml = await text;
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, 'text/xml');
    const items = Array.from(doc.querySelectorAll('item'));
    
    return {
      status,
      contentType,
      itemCount: items.length,
      items: items.map(item => ({
        title: item.querySelector('title')?.textContent,
        link: item.querySelector('link')?.textContent,
        pubDate: item.querySelector('pubDate')?.textContent,
        description: item.querySelector('description')?.textContent?.substring(0, 100)
      }))
    };
  })
```

**Pass criteria:**
- `/feed.xml` returns 200 with XML content-type
- Exactly 8 items in feed
- Each item has required RSS fields
- Links match post URLs at `/iavision/{slug}/`

---

### B-07: Comments OFF (giscus Flag)

**Preconditions:** On any post page  
**Steps:**
1. Search page HTML for `giscus` string
2. Assert zero occurrences (§11.3 flag OFF)

**Assertion snippet:**
```js
document.documentElement.outerHTML.includes('giscus')
```

**Pass criteria:** Returns `false` (no giscus markup anywhere)

---

### B-08: Draft Handling

**Preconditions:** Check if any posts have `draft: true` in frontmatter  
**Steps:**
1. Read `src/content/posts/*.md` files
2. Identify posts with `draft: true`
3. Assert those posts excluded from:
   - Index page card list
   - RSS feed items
   - Build output (if applicable)

**Note:** If no draft posts exist, this test trivially passes. Document finding in results.

**Implementation:** This requires filesystem access outside browser context. Use terminal to grep frontmatter:

```bash
grep -l "draft: true" src/content/posts/*.md
```

If matches found, verify they don't appear on `/iavision/` or in feed.xml.

---

## Suite S — Search (Pagefind Integration)

### Gate Probe

**Check:** Does `#search` element exist on `/iavision/`?

```js
({ 
  gated: !document.querySelector('#search') 
})
```

**If `gated === true`:** Record `GATED(T5)` for entire suite S, skip remaining tests.  
**If `gated === false`:** Proceed with S-01 through S-03.

---

### S-01: Lazy Load Pagefind Assets

**Preconditions:** On `/iavision/` index (gate passed)  
**Steps:**
1. Monitor network requests before user interaction
2. Assert Pagefind assets NOT requested initially
3. Focus/click `#search` input
4. Verify Pagefind assets now load

**Implementation:** Use `browser_network_requests` filtered for `pagefind` strings

**Pass criteria:**
- Zero pagefind-related requests before search focus
- Assets load after user interacts with search

---

### S-02: Query "LED" Returns Correct Result

**Preconditions:** Search box focused  
**Steps:**
1. Type `LED` into search input
2. Wait for results to render
3. Assert results include link to `LED LIGHT LAB` post
4. Click result → verify navigation to correct page

**Assertion snippet:**
```js
(() => {
  const results = Array.from(document.querySelectorAll('.pagefind-ui__result, [data-pagefind-result]'));
  
  return results.map(r => ({
    title: r.querySelector('a')?.textContent.trim(),
    href: r.querySelector('a')?.href
  }));
})()
```

**Pass criteria:**
- Results appear after typing query
- LED LIGHT LAB post appears in results
- Clicking result navigates to `/iavision/led-light-lab/`

---

### S-03: Scoped Search + Empty State

**Preconditions:** Search functional  
**Steps:**
1. Type `STEM Explorers` → should return course (after T8 activates)
2. Type gibberish query (e.g., `xyzabc123`) → assert no-results UI appears
3. Verify zero console errors during search operations
4. Check header/footer excluded from index (`data-pagefind-ignore` attribute)

**Note:** STEM Explorers test gated until T8 lands; for now just verify empty state works

**Assertion snippet (empty state):**
```js
(() => {
  const noResults = document.querySelector('.pagefind-ui__result-empty, [data-no-results]');
  
  return {
    hasNoResultsUI: !!noResults,
    noResultsText: noResults?.textContent.trim()
  };
})()
```

**Pass criteria:**
- Gibberish query shows appropriate no-results message
- No console errors during search
- Header/footer marked with `data-pagefind-ignore`

---

## Suite R — RSS Redirect (Local File Check)

### R-01: `/feed/` → `/feed.xml` Redirect

**Preconditions:** T10 not yet active; check local file instead  
**Steps:**
1. Read `public/_redirects` file via filesystem
2. Assert row exists: `/feed/ /feed.xml 301`
3. Note: Full 301 verification requires deployment (gated T10)

**Implementation:** Terminal command:

```bash
grep "/feed/" public/_redirects
```

**Pass criteria:** Row found in `_redirects` file (local assertion only; full redirect test gated T10)

---

## Discovery Mode Execution Pattern

For each planned suite:

1. **Navigate to target route**
2. **Run gate probe** (first eval call)
3. **If gated:** Record `GATED(T5)` status, skip all remaining tests in suite
4. **If not gated:** Execute full test sequence

**Example result entry for gated suite:**

```json
{
  "id": "B-01",
  "tier": "planned",
  "status": "GATED(T5)",
  "duration_s": 2,
  "steps": [
    {"tool": "browser_evaluate", "ok": true, "result": {"gated": true}}
  ],
  "evidence": {
    "gateProbeResult": true,
    "reason": "Stub-note present or no post cards found"
  },
  "screenshot": null
}
```

---

## Activation Checklist (When T5 Lands)

Before flipping suites B/S/R to `current`:

- [ ] `src/content/config.ts` schema validation implemented
- [ ] `/iavision/` index renders post cards from content collection
- [ ] Post templates at `/iavision/[slug]/` working
- [ ] Pagefind search integrated and functional
- [ ] `/feed.xml` generated with 8 items
- [ ] All verbatim copy strings verified against spec §8.3/§9.1
- [ ] M-21 promo copy check completed with owner

After activation:
- Delete gate probes from these suites
- Move to current tier execution order
- Re-run full test suite to confirm no regressions

---

## Known Issues & Notes

1. **Post count:** 8 posts migrated in T2 (not spec's potentially stale number)
2. **Date format:** Must match `March 28, 2025` style (long month name, comma, year)
3. **Author field:** All posts show `Written by ialabs1` per migration
4. **Tie-breaking:** Two posts share 2025-02-08 date — check implementation for secondary sort
5. **Q5 unresolved:** Privacy/Terms pages status unknown — assert absence until DECISIONS updated

---

## Pass/Fail Summary Format

Same as current tier tests:

```json
{
  "id": "B-02",
  "tier": "planned",
  "status": "PASS|FAIL|GATED(T5)",
  "duration_s": 12,
  "steps": [...],
  "evidence": {...},
  "screenshot": null
}
```

On FAIL after gate passes: capture screenshot and detailed evidence.  
On GATED: no screenshot needed (expected state).