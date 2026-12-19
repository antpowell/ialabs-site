# Suite 20 — About/Info/Waiver/Resources Tests (Current Tier)

**Tier:** current  
**Suite:** W (Shell pages)  
**Routes:** `/about/`, `/info/`, `/liability-waiver/`, `/resources/`  
**Preconditions:** Production build served on port 7100

---

## Overview

These are the T4 shell pages built with VERBATIM copy from the build spec. Forms are deferred to T7, so these tests validate structure and content **without forms**. After T7 lands, W-07/W-08/W-09 "no form" assertions move to F-01 and get removed here.

---

## W-01: About Page Structure

**Preconditions:** Navigate to `/about/`  
**Steps:**
1. Count sections (expect 8)
2. Extract H1 text → should be `About IA Labs`
3. Find `.badge` element → should contain `Established 2015`
4. Extract all H2 texts in order
5. Verify hero CTA button href points to impact deck

**Expected H2 sequence:**
1. `Who We Are`
2. `The Problem We're Solving`
3. `What We Do`
4. `Our Impact`
5. `What Makes Us Different`
6. `IA Labs Vision`
7. `Get Involved with IA Labs`

**Assertion snippet:**
```js
(() => {
  const h1 = document.querySelector('h1');
  const badge = document.querySelector('.badge');
  const h2s = Array.from(document.querySelectorAll('main h2')).map(h => h.textContent.trim());
  
  return {
    h1Text: h1?.textContent.trim(),
    badgeText: badge?.textContent.trim(),
    h2Order: h2s,
    sectionCount: document.querySelectorAll('main section').length
  };
})()
```

**Pass criteria:**
- `sectionCount === 8`
- H1 matches exactly
- Badge contains "Established 2015"
- H2 order matches expected sequence
- Hero CTA href matches impact deck URL from site.yaml

---

## W-02: About Copy Anchors

**Preconditions:** On About page  
**Steps:**
1. Find "Who We Are" section paragraphs
2. Verify presence of key strings:
   - `EIN 99-0865238`
   - `Founded in 2015`
   - `HBCU`
3. Spot-assert full VERBATIM strings per §8.2 item 2 (read spec for exact text)

**Data source:** Build spec §8.2 item 2 — Who We Are section content

**Assertion snippet:**
```js
(() => {
  const whoWeAre = Array.from(document.querySelectorAll('section'))
    .find(s => s.querySelector('h2')?.textContent.includes('Who We Are'));
  
  const paragraphs = Array.from(whoWeAre?.querySelectorAll('p') || []);
  const fullText = paragraphs.map(p => p.textContent).join(' ');
  
  return {
    hasEIN: fullText.includes('EIN 99-0865238'),
    hasFounded: fullText.includes('Founded in 2015'),
    hasHBCU: fullText.includes('HBCU'),
    paragraphCount: paragraphs.length
  };
})()
```

**Pass criteria:**
- All three key strings present in Who We Are section
- Paragraph count reasonable (typically 2-4)

---

## W-03: About Accordions

**Preconditions:** On About page  
**Steps:**
1. Count `details.accordion` elements (expect 3)
2. Extract summary titles in order
3. Assert all closed initially
4. Test toggle behavior on first accordion

**Expected titles:**
1. `Community Events`
2. `STEAM Family Challenges`
3. `School Outreach Programs`

**Assertion snippet:**
```js
(() => {
  const accordions = Array.from(document.querySelectorAll('details.accordion'));
  
  return {
    count: accordions.length,
    titles: accordions.map(a => a.querySelector('summary')?.textContent.trim()),
    allClosed: accordions.every(a => !a.hasAttribute('open'))
  };
})()
```

**Toggle test (via browser_click):**
1. Click first accordion summary → assert opens
2. Click again → assert closes

**Pass criteria:**
- Exactly 3 accordions with correct titles
- All start closed
- Toggle works correctly

---

## W-04: About Stats + Award Note

**Preconditions:** On About page  
**Steps:**
1. Find stats section (same 3 stats as Home)
2. Verify values/labels match `stats.yaml`
3. Find `.award-note` element
4. Assert contains text about 2017 conference award

**Expected award note content:**
`1st place at the Emerging Researchers Network Conference in 2017`

**Note:** DECISIONS item 5 mentions live page appends qualifiers ("…through our programs", etc.) but spec says use stats.yaml verbatim without qualifiers.

**Assertion snippet:**
```js
(() => {
  const stats = Array.from(document.querySelectorAll('.stats-grid .stat'));
  const awardNote = document.querySelector('.award-note');
  
  return {
    statCount: stats.length,
    statsData: stats.map(s => ({
      value: s.querySelector('.stat-value')?.textContent.trim(),
      label: s.querySelector('.stat-label')?.textContent.trim()
    })),
    awardNoteText: awardNote?.textContent.trim()
  };
})()
```

**Pass criteria:**
- Same 3 stats as Home page (values from stats.yaml)
- Award note contains expected conference text

---

## W-05: Differences + Get Involved Section

**Preconditions:** On About page  
**Steps:**
1. Count `.diff-item` elements (expect 4)
2. Extract bold leads in spec order
3. Find "Get Involved" list → should have 4 items
4. Verify last item ends with `Stay connected: Follow our journey on LinkedIn` (plain text, NO link per Q4)
5. Check closing sentence present
6. Verify second deck CTA exists

**Assertion snippet:**
```js
(() => {
  const diffItems = Array.from(document.querySelectorAll('.diff-item'));
  const involvedList = Array.from(document.querySelectorAll('section'))
    .find(s => s.querySelector('h2')?.textContent.includes('Get Involved'))
    ?.querySelector('ul');
  
  const listItems = Array.from(involvedList?.querySelectorAll('li') || []);
  const lastItemText = listItems[listItems.length - 1]?.textContent.trim();
  
  return {
    diffItemCount: diffItems.length,
    diffLeads: diffItems.map(d => d.querySelector('strong')?.textContent.trim()),
    involvedItemCount: listItems.length,
    lastItemEndsWithLinkedIn: lastItemText?.includes('Follow our journey on LinkedIn'),
    hasLinkInLastItem: !!listItems[listItems.length - 1]?.querySelector('a')
  };
})()
```

**Pass criteria:**
- Exactly 4 difference items with correct bold leads
- Get Involved list has 4 items
- Last item mentions LinkedIn as plain text (no anchor tag)
- Closing sentence and second deck CTA present

---

## W-06: Photo Strip

**Preconditions:** On About page, scrolled to bottom  
**Steps:**
1. Find `.photo-strip` container
2. Count images (expect 8)
3. Validate each img has non-empty alt, `loading="lazy"`, and srcset

**Data source:** All eight strip photos resolve from `gallery.yaml` variants (DECISIONS item 4)

**Assertion snippet:**
```js
(() => {
  const strip = document.querySelector('.photo-strip');
  const imgs = Array.from(strip?.querySelectorAll('img') || []);
  
  return {
    count: imgs.length,
    allHaveAlt: imgs.every(img => img.alt?.trim().length > 0),
    allLazy: imgs.every(img => img.loading === 'lazy'),
    allHaveSrcset: imgs.every(img => !!img.srcset)
  };
})()
```

**Pass criteria:**
- Exactly 8 images in strip
- All meet accessibility and lazy loading requirements

---

## W-07: Info Shell (No Form Until T7)

**Preconditions:** Navigate to `/info/`  
**Steps:**
1. Verify H1 is `Information`
2. Check `<title>` matches M-01 map (`Register – IA LABS`)
3. Find intro copy → must match §8.4 VERBATIM
4. Look for stub-note mentioning form lands T7
5. **Assert NO `form` element in main** (until T7)

**Important:** This "no form" assertion moves to F-01 when T7 activates and gets removed from here.

**Assertion snippet:**
```js
(() => {
  const h1 = document.querySelector('h1');
  const main = document.querySelector('main');
  const forms = Array.from(main?.querySelectorAll('form') || []);
  const stubNote = document.querySelector('.stub-note');
  
  return {
    h1Text: h1?.textContent.trim(),
    title: document.title,
    hasForm: forms.length > 0,
    formCount: forms.length,
    hasStubNote: !!stubNote,
    stubNoteText: stubNote?.textContent.trim()
  };
})()
```

**Pass criteria:**
- H1 = "Information"
- Title = "Register – IA LABS" (en dash)
- Zero form elements in main
- Stub-note present indicating T7 pending

---

## W-08: Waiver Legal Text

**Preconditions:** Navigate to `/liability-waiver/`  
**Steps:**
1. Verify H1 and title match spec (`LIABILITY WAIVER` per C-1 fix)
2. Find 2 sub lines below H1
3. Count `.legal p` paragraphs (expect 5)
4. Compare each paragraph to §8.6 VERBATIM text (normalized whitespace)
5. Find `.small-print` section → verify exact text
6. **Assert NO form element** (until T7)

**Assertion snippet:**
```js
(() => {
  const h1 = document.querySelector('h1');
  const legalParas = Array.from(document.querySelectorAll('.legal p'));
  const smallPrint = document.querySelector('.small-print');
  const main = document.querySelector('main');
  const forms = Array.from(main?.querySelectorAll('form') || []);
  
  return {
    h1Text: h1?.textContent.trim(),
    title: document.title,
    legalParaCount: legalParas.length,
    legalTexts: legalParas.map(p => p.textContent.trim()),
    smallPrintText: smallPrint?.textContent.trim(),
    hasForm: forms.length > 0
  };
})()
```

**Pass criteria:**
- H1/title correct per C-1 fix
- Exactly 5 legal paragraphs matching spec verbatim
- Small-print section present with exact text
- Zero form elements (until T7)

---

## W-09: Resources Shell

**Preconditions:** Navigate to `/resources/`  
**Steps:**
1. Verify H1 is `Resources`
2. Find lead paragraph → should contain `Get your FREE STEAM Resources`
3. Look for stub-note
4. **Assert NO form element** (until T7)

**Assertion snippet:**
```js
(() => {
  const h1 = document.querySelector('h1');
  const main = document.querySelector('main');
  const forms = Array.from(main?.querySelectorAll('form') || []);
  const leadPara = main?.querySelector('p');
  
  return {
    h1Text: h1?.textContent.trim(),
    leadText: leadPara?.textContent.trim(),
    hasForm: forms.length > 0,
    formCount: forms.length
  };
})()
```

**Pass criteria:**
- H1 = "Resources"
- Lead paragraph contains expected text
- Zero form elements (until T7)

---

## Verbatim Copy Sources

Before writing assertions, read these files for exact strings:

1. **Build spec §8.2** — About page content specification
2. **Build spec §8.4** — Information page intro copy
3. **Build spec §8.6** — Liability waiver legal paragraphs (5 VERBATIM)
4. **Build spec §8.7** — Resources page pitch
5. **DECISIONS.md items 4, 5, 9** — Live-vs-spec deltas and implementation notes

**Important:** Use normalized whitespace comparison for verbatim checks (collapse multiple spaces/newlines to single space). Legal text must match EXACTLY including punctuation.

---

## Component Dependencies

These pages use shared components:

- `BaseLayout.astro` — SEO head, header, footer
- `Accordion.astro` — For About page "What We Do" section
- `NewsletterEmbed.astro` — Renders nothing without env var (tested in N-09)

**No source modifications allowed during test execution.**

---

## Execution Notes

1. **Route order:** Test `/about/` first (most complex), then others
2. **Scroll positions:** Some elements require scrolling into view before interaction
3. **Form absence checks:** Critical for T7 gate — these assertions will be removed when forms land
4. **Legal text precision:** Waiver paragraphs must match character-for-character (normalized whitespace only)

---

## Known Issues & Workarounds

1. **DECISIONS item 4:** About page has 3 image placements beyond §8.2's text (live parity, not new feature)
2. **DECISIONS item 5:** Stats on About append qualifiers in live but spec says use stats.yaml verbatim — test validates spec version
3. **DECISIONS item 9:** Info H1 stayed "Information" per spec naming, while title remains "Register – IA LABS"

---

## Pass/Fail Summary Format

Each test appends one JSON line:

```json
{
  "id": "W-08",
  "tier": "current",
  "status": "PASS",
  "duration_s": 5,
  "steps": [
    {"tool": "browser_evaluate", "ok": true}
  ],
  "evidence": {
    "legalParaCount": 5,
    "h1Text": "LIABILITY WAIVER",
    "hasForm": false
  },
  "screenshot": null
}
```

On FAIL: include screenshot path and detailed evidence showing expected vs. actual values.