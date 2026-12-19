# Suite 10 — Home Page Tests (Current Tier)

**Tier:** current  
**Suite:** H (Home page)  
**Route:** `/`  
**Preconditions:** Production build served on port 7100

---

## Overview

The home page is the most complex route with 8 sections, interactive components (carousel, accordions), and extensive verbatim copy. This suite validates structure, content accuracy, component behavior, and responsive design.

---

## H-01: Section Order & Headings

**Preconditions:** Navigate to `/`  
**Steps:**
1. Count all `<section>` elements within `<main>`
2. Extract H1 text
3. Extract all H2 texts in document order
4. Compare to expected sequence

**Expected structure:**
- Total sections: 8
- H1: `Talent is Universal. Opportunity is Not.`
- H2 sequence (in order):
  1. `IA LABS BY THE NUMBERS`
  2. `The Crisis in Our Classrooms:`
  3. `How IA LABS Bridges the Gap`
  4. `Trusted by Families and Communities`
  5. `What we do.`
  6. `MEET US IN THE FIELD`
  7. `Build the Future With Us.`

**Assertion snippet:**
```js
(() => {
  const sections = Array.from(document.querySelectorAll('main section'));
  const h1 = document.querySelector('h1');
  const h2s = Array.from(document.querySelectorAll('main h2')).map(h => h.textContent.trim());
  
  return {
    sectionCount: sections.length,
    h1Text: h1?.textContent.trim(),
    h2Order: h2s
  };
})()
```

**Pass criteria:**
- `sectionCount === 8`
- `h1Text` matches exactly (including period)
- `h2Order` array matches expected sequence exactly

---

## H-02: Hero Section

**Preconditions:** On Home page  
**Steps:**
1. Verify `.hero` element exists
2. Check `--hero-image` CSS custom property is set
3. Validate hero logo image alt text
4. Extract hero paragraph text (must match §8.1 item 1 VERBATIM)
5. Find CTA buttons and validate hrefs/target attributes

**Expected values:**
- Hero logo alt: `IA LABS`
- DONATIONS button href: value from `site.external.donations` (`https://square.link/u/dDi1jMvx`)
- SEE OUR IMPACT button href: impact deck URL from site.yaml
- Both CTAs: `target="_blank"` and `rel="noopener"`

**Assertion snippet:**
```js
(() => {
  const hero = document.querySelector('.hero');
  const heroLogo = document.querySelector('.hero-logo img');
  const ctas = Array.from(document.querySelectorAll('.hero .btn'));
  
  return {
    hasHeroImage: hero?.style.getPropertyValue('--hero-image') !== '',
    logoAlt: heroLogo?.alt,
    ctaCount: ctas.length,
    ctas: ctas.map(c => ({ 
      text: c.textContent.trim(), 
      href: c.href, 
      target: c.target,
      rel: c.rel 
    }))
  };
})()
```

**Pass criteria:**
- `hasHeroImage === true`
- `logoAlt === "IA LABS"`
- 2 CTA buttons present with correct hrefs and attributes

---

## H-03: Stats Grid

**Preconditions:** On Home page  
**Steps:**
1. Count `.stats-grid .stat` elements
2. Extract value/label pairs from each stat
3. Compare to `src/data/stats.yaml` values

**Expected:** 3 stats matching stats.yaml (`500+`, `20+`, `100%` with their labels)

**Data source:** Read `src/data/stats.yaml` before writing assertions — values must track repo, not hardcoded

**Assertion snippet:**
```js
(() => {
  const stats = Array.from(document.querySelectorAll('.stats-grid .stat'));
  
  return stats.map(s => ({
    value: s.querySelector('.stat-value')?.textContent.trim(),
    label: s.querySelector('.stat-label')?.textContent.trim()
  }));
})()
```

**Pass criteria:**
- Exactly 3 stat elements
- Values and labels match stats.yaml exactly

---

## H-04: Crisis Band (Navy Section)

**Preconditions:** On Home page  
**Steps:**
1. Find `.band-navy` section
2. Count `.bold-lead-list li` elements (expect 3)
3. Extract `<strong>` lead text from each bullet
4. Verify body copy matches §8.1 item 3 VERBATIM
5. Check for DECISIONS item 3: no stray `:` or `"` characters
6. Validate image has non-empty alt, `loading="lazy"`, and srcset with 400/800/1200w entries

**Expected strong leads:**
- `Lack of Equipment:`
- `The Guidance Gap:`
- `The Cost Barrier:`

**Assertion snippet:**
```js
(() => {
  const band = document.querySelector('.band-navy');
  const bullets = Array.from(band?.querySelectorAll('.bold-lead-list li') || []);
  
  return bullets.map(li => ({
    strongText: li.querySelector('strong')?.textContent.trim(),
    fullText: li.textContent.trim()
  }));
})()
```

**Image validation:**
```js
(() => {
  const band = document.querySelector('.band-navy');
  const img = band?.querySelector('img');
  
  return {
    hasAlt: img?.alt?.trim().length > 0,
    isLazy: img?.loading === 'lazy',
    hasSrcset: !!img?.srcset,
    srcsetWidths: img?.srcset?.match(/\d+w/g) || []
  };
})()
```

**Pass criteria:**
- 3 bullets with exact strong leads
- Body copy matches spec verbatim (normalized whitespace comparison)
- No stray punctuation per DECISIONS item 3
- Image meets all accessibility/loading requirements

---

## H-05: Bridge Cards

**Preconditions:** On Home page  
**Steps:**
1. Count `.bridge-card` elements (expect 3)
2. Extract titles in order
3. Verify each card contains `.bridge-gap` starting with `The Gap:` and `.bridge-solution` starting with `Our Solution:`
4. Check `.bridge-icon` is a `<span aria-hidden="true">`, NOT an img

**Expected card titles (in order):**
1. `The Access Bridge`
2. `The Mentorship Bridge`
3. `The Future Bridge`

**DECISIONS item 8:** Icons are CSS backgrounds on span, not img elements

**Assertion snippet:**
```js
(() => {
  const cards = Array.from(document.querySelectorAll('.bridge-card'));
  
  return cards.map(card => ({
    title: card.querySelector('h3')?.textContent.trim(),
    gap: card.querySelector('.bridge-gap')?.textContent.trim(),
    solution: card.querySelector('.bridge-solution')?.textContent.trim(),
    iconIsSpan: card.querySelector('.bridge-icon')?.tagName === 'SPAN',
    iconAriaHidden: card.querySelector('.bridge-icon')?.getAttribute('aria-hidden')
  }));
})()
```

**Pass criteria:**
- Exactly 3 cards with correct title order
- Each has gap/solution sections with proper prefixes
- All icons are spans with `aria-hidden="true"` (not imgs)

---

## H-06: Testimonials

**Preconditions:** On Home page  
**Steps:**
1. Count `.testimonial` elements (expect 2)
2. Extract star ratings aria-labels
3. Extract author names
4. Verify blockquote text matches §8.1 item 5 VERBATIM

**Expected values:**
- First testimonial: `Rating: 5 out of 5`, author `— Evelyn Hawthorne`
- Second testimonial: `Rating: 4 out of 5`, author `— Maxwell Sterling`

**Assertion snippet:**
```js
(() => {
  const testimonials = Array.from(document.querySelectorAll('.testimonial'));
  
  return testimonials.map(t => ({
    starsAriaLabel: t.querySelector('.stars')?.getAttribute('aria-label'),
    author: t.querySelector('.author')?.textContent.trim(),
    quote: t.querySelector('blockquote')?.textContent.trim()
  }));
})()
```

**Pass criteria:**
- Exactly 2 testimonials
- Star ratings and authors match expected values exactly
- Quote text matches spec verbatim (normalized whitespace)

---

## H-07: Accordions (4 Total, Live Parity)

**Preconditions:** On Home page  
**Steps:**
1. Count `details.accordion` elements (expect 4 per DECISIONS item 1)
2. Extract summary texts in order
3. Verify exactly one has `[open]` attribute (Genius Labs)
4. Test toggle behavior: click closed summary → opens, click again → closes
5. Validate IAVision accordion contains link to `/iavision/`
6. Validate Donate accordion contains donations CTA href

**Expected summaries (in order):**
1. `Community Outreach` (DECISIONS item 1 — live parity addition)
2. `Knowledge Portal | IAVision`
3. `After School Program | Genius Labs` ← should be open initially
4. `Want to Donate?`

**Note:** Spec §8.1 lists 3 accordions but live has 4 (DECISIONS item 1). Test validates live reality.

**Assertion snippet:**
```js
(() => {
  const accordions = Array.from(document.querySelectorAll('details.accordion'));
  
  return {
    count: accordions.length,
    summaries: accordions.map(a => a.querySelector('summary')?.textContent.trim()),
    openIndices: accordions.map((a, i) => a.hasAttribute('open') ? i : -1).filter(i => i >= 0)
  };
})()
```

**Toggle test (manual via browser_click):**
1. Click first accordion summary → assert it opens (has `open` attribute)
2. Click same summary again → assert it closes (no `open` attribute)

**Link validation:**
```js
(() => {
  const accordions = Array.from(document.querySelectorAll('details.accordion'));
  const iavisionAcc = accordions.find(a => a.querySelector('summary')?.textContent.includes('IAVision'));
  const donateAcc = accordions.find(a => a.querySelector('summary')?.textContent.includes('Donate'));
  
  return {
    iavisionHasLink: !!iavisionAcc?.querySelector('a[href="/iavision/"]'),
    donateHasCta: !!donateAcc?.querySelector('.btn')
  };
})()
```

**Pass criteria:**
- Exactly 4 accordions with correct summary order
- Exactly one open initially (index 2 = Genius Labs)
- Toggle behavior works correctly
- Required links present in respective accordions

---

## H-08: Carousel Structure

**Preconditions:** On Home page  
**Steps:**
1. Count `[data-carousel-slide]` elements (expect 16 from gallery.yaml)
2. Verify track has `tabindex="0"`, `role="group"`, and aria-label
3. Validate every slide img: non-empty alt, `loading="lazy"`, srcset present
4. Check prev/next buttons exist with correct labels

**Data source:** Gallery count comes from `src/data/gallery.yaml` (16 carousel picks)

**Assertion snippet:**
```js
(() => {
  const track = document.querySelector('[data-carousel-track]');
  const slides = Array.from(document.querySelectorAll('[data-carousel-slide]'));
  const prevBtn = document.querySelector('[data-carousel-prev]');
  const nextBtn = document.querySelector('[data-carousel-next]');
  
  return {
    slideCount: slides.length,
    trackTabindex: track?.getAttribute('tabindex'),
    trackRole: track?.getAttribute('role'),
    trackAriaLabel: track?.getAttribute('aria-label'),
    prevDisabled: prevBtn?.disabled,
    nextDisabled: nextBtn?.disabled,
    allImgsLazy: slides.every(s => s.querySelector('img')?.loading === 'lazy'),
    allImgsHaveAlt: slides.every(s => s.querySelector('img')?.alt?.trim().length > 0),
    allImgsHaveSrcset: slides.every(s => !!s.querySelector('img')?.srcset)
  };
})()
```

**Pass criteria:**
- Exactly 16 slides
- Track has correct ARIA attributes
- All images meet lazy loading and accessibility requirements
- Both control buttons present

---

## H-09: Carousel Behavior

**Preconditions:** On Home page, carousel visible  
**Steps:**
1. At start position: assert prev disabled, next enabled
2. Click next → measure scrollLeft delta (should ≈ slide width + gap, ±8px tolerance)
3. Wait for scroll end (use `browser_wait_for` time 1s or check scroll completion)
4. Click prev → assert returns to ≈0 and prev disables again
5. Loop next until end (≤20 clicks): assert next becomes disabled, prev enabled
6. Verify final scrollLeft ≈ `scrollWidth - clientWidth` (±2px)
7. Keyboard test: focus track via eval `.focus()`, press ArrowRight → verify native scroll-snap works

**Reduced-motion variant:** Emulate via CDP (`browser_run_code_unsafe` → `Emulation.setEmulatedMedia` prefers-reduced-motion reduce) before page load; assert scroll still functions (behavior flag is auto — no smooth-wait needed)

**Measurement snippet (before/after click):**
```js
(() => { 
  const t = document.querySelector('[data-carousel-track]');
  return { 
    left: t.scrollLeft, 
    max: t.scrollWidth - t.clientWidth,
    prevDisabled: document.querySelector('[data-carousel-prev]').disabled,
    nextDisabled: document.querySelector('[data-carousel-next]').disabled 
  }; 
})()
```

**Pass criteria:**
- Initial state correct (prev disabled at start)
- Scroll deltas within tolerance
- Button disable states update correctly at boundaries
- Keyboard navigation works
- Reduced-motion mode functions without errors

---

## H-09a: Carousel Aspect Ratio Constraint

**Preconditions:** On Home page, carousel visible  
**Steps:**
1. Verify all `.carousel-slide` elements have consistent computed aspect ratio (3:2)
2. Check that each slide's img has `object-fit: cover` applied
3. Validate no empty space above/below images within slides
4. Assert all slides have identical height regardless of original image dimensions

**Assertion snippet:**
```js
(() => {
  const slides = Array.from(document.querySelectorAll('[data-carousel-slide]'));
  
  return slides.map((slide, i) => {
    const style = getComputedStyle(slide);
    const img = slide.querySelector('img');
    const imgStyle = img ? getComputedStyle(img) : null;
    
    return {
      index: i,
      slideWidth: slide.offsetWidth,
      slideHeight: slide.offsetHeight,
      aspectRatio: style.aspectRatio,
      overflow: style.overflow,
      imgObjectFit: imgStyle?.objectFit,
      imgWidth: img?.offsetWidth,
      imgHeight: img?.offsetHeight,
      hasEmptySpace: img && (img.offsetHeight < slide.offsetHeight)
    };
  });
})()
```

**Pass criteria:**
- All slides have `aspect-ratio: 3 / 2` (or equivalent computed value ~1.5)
- All slides have `overflow: hidden`
- All images have `object-fit: cover`
- No slide has empty space (`img.offsetHeight === slide.offsetHeight`)
- All slides have identical dimensions (width and height match across all 16 slides)

---

## H-09b: Carousel Wrap-Around Navigation

**Preconditions:** On Home page, carousel at first slide  
**Steps:**
1. Verify initial position is slide 0 (scrollLeft ≈ 0)
2. Click "prev" button → assert wraps to last slide (scrollLeft jumps to max)
3. Click "next" button → assert wraps back to first slide (scrollLeft returns to ≈0)
4. Navigate to last slide manually, then click "next" → should wrap to first
5. Test keyboard: focus track, press ArrowLeft on first slide → wraps to last
6. Verify buttons never become disabled (wrap-around means infinite navigation)

**Measurement snippet:**
```js
(() => {
  const track = document.querySelector('[data-carousel-track]');
  const prevBtn = document.querySelector('[data-carousel-prev]');
  const nextBtn = document.querySelector('[data-carousel-next]');
  
  return {
    scrollLeft: track.scrollLeft,
    maxScroll: track.scrollWidth - track.clientWidth,
    atStart: track.scrollLeft <= 1,
    atEnd: track.scrollLeft >= (track.scrollWidth - track.clientWidth) - 1,
    prevDisabled: prevBtn.disabled,
    nextDisabled: nextBtn.disabled
  };
})()
```

**Wrap-around test sequence:**
```js
// Step 1: Record initial state
const initialState = evaluate(() => ({
  scrollLeft: document.querySelector('[data-carousel-track]').scrollLeft,
  atStart: document.querySelector('[data-carousel-track]').scrollLeft <= 1
}));

// Step 2: Click prev (should wrap to end)
click('[data-carousel-prev]');
waitForTimeout(500); // Wait for smooth scroll

const afterPrev = evaluate(() => ({
  scrollLeft: document.querySelector('[data-carousel-track]').scrollLeft,
  atEnd: document.querySelector('[data-carousel-track]').scrollLeft >= 
          (document.querySelector('[data-carousel-track]').scrollWidth - 
           document.querySelector('[data-carousel-track]').clientWidth) - 10
}));

// Step 3: Click next (should wrap back to start)
click('[data-carousel-next]');
waitForTimeout(500);

const afterNext = evaluate(() => ({
  scrollLeft: document.querySelector('[data-carousel-track]').scrollLeft,
  atStart: document.querySelector('[data-carousel-track]').scrollLeft <= 10
}));

return { initialState, afterPrev, afterNext };
```

**Pass criteria:**
- Clicking "prev" on first slide moves to last slide (scrollLeft ≈ maxScroll)
- Clicking "next" on last slide moves to first slide (scrollLeft ≈ 0)
- Both buttons remain enabled at all times (never disabled)
- Keyboard ArrowLeft/ArrowRight also wrap around correctly
- Smooth scrolling behavior works with wrap-around

---

## H-09c: Carousel Auto-Rotation

**Preconditions:** On Home page, carousel visible, no user interaction  
**Steps:**
1. Record initial scroll position
2. Wait 6 seconds (longer than AUTO_ROTATE_DELAY of 5s)
3. Assert scroll position has changed (auto-rotation occurred)
4. Hover over carousel → wait 2 seconds → assert position unchanged (paused)
5. Move mouse away → wait 6 seconds → assert position changed again (resumed)

**Auto-rotation detection snippet:**
```js
(() => {
  const track = document.querySelector('[data-carousel-track]');
  return {
    scrollLeft: track.scrollLeft,
    timestamp: Date.now()
  };
})()
```

**Pause/resume test:**
```js
// Record position before hover
const beforeHover = evaluate(() => document.querySelector('[data-carousel-track]').scrollLeft);

// Hover over carousel
hover('[data-carousel]');
waitForTimeout(2000);

// Check position unchanged during hover
const duringHover = evaluate(() => document.querySelector('[data-carousel-track]').scrollLeft);

// Move mouse away
mouseMove(0, 0); // Or move outside carousel bounds
waitForTimeout(6000);

// Check position changed after resume
const afterResume = evaluate(() => document.querySelector('[data-carousel-track]').scrollLeft);

return {
  beforeHover,
  duringHover,
  afterResume,
  pausedDuringHover: Math.abs(duringHover - beforeHover) < 5,
  resumedAfterLeave: Math.abs(afterResume - duringHover) > 50
};
```

**Pass criteria:**
- Carousel auto-advances every ~5 seconds when idle
- Auto-rotation pauses on mouse hover
- Auto-rotation resumes after mouse leaves
- Position changes are detectable (>50px delta between checks)

---

## H-10: CTA Band

**Preconditions:** On Home page, scrolled to bottom  
**Steps:**
1. Find "Download Partnership Deck (PDF)" link → verify href = impact deck URL
2. Find "Contact Us" link → verify href = `/info/`
3. Click Contact Us → assert navigation occurs

**Assertion snippet:**
```js
(() => {
  const ctaBand = document.querySelector('.cta-band, section:last-of-type');
  const links = Array.from(ctaBand?.querySelectorAll('a') || []);
  
  return links.map(a => ({
    text: a.textContent.trim(),
    href: a.href
  }));
})()
```

**Pass criteria:**
- Partnership deck link points to correct external URL
- Contact Us routes to `/info/` on click

---

## H-11: No Horizontal Overflow (Responsive)

**Preconditions:** On Home page  
**Steps:**
1. For each width in [640, 768, 1024, 1280]:
   - Resize viewport to that width
   - Evaluate overflow check
   - Assert carousel controls and CTA buttons reachable (bounding rect within viewport)

**Assertion snippet (run at each width):**
```js
({ 
  w: innerWidth, 
  scrollW: document.documentElement.scrollWidth,
  pass: document.documentElement.scrollWidth <= innerWidth 
})
```

**Button reachability check:**
```js
(() => {
  const controls = Array.from(document.querySelectorAll('[data-carousel-prev], [data-carousel-next], .btn'));
  
  return controls.map(el => {
    const rect = el.getBoundingClientRect();
    return {
      text: el.textContent?.trim().substring(0, 30),
      withinViewport: rect.right <= window.innerWidth && rect.left >= 0
    };
  });
})()
```

**Pass criteria:**
- `scrollWidth <= innerWidth` at all tested widths
- All interactive elements have bounding rects fully within viewport

---

## Verbatim Copy Sources

Before writing assertions, read these files for exact strings:

1. **Build spec §8.1** — Home page content specification
2. **DECISIONS.md items 1, 3, 6, 8, 13, 14** — Live-vs-spec deltas and implementation notes
3. **`src/data/site.yaml`** — External links, contact info
4. **`src/data/stats.yaml`** — Statistics values/labels
5. **`src/data/testimonials.yaml`** — Testimonial content

**Important:** Use normalized whitespace comparison for verbatim checks (collapse multiple spaces/newlines to single space).

---

## Component Dependencies

This suite tests components built in T3:

- `Accordion.astro` — Native `<details>` elements
- `Carousel.astro` + `src/scripts/carousel.ts` — Scroll-snap track with prev/next controls
- `StatBlock.astro` — Statistics display
- `TestimonialCard.astro` — Quote cards with star ratings

**No source modifications allowed during test execution.** If a test fails due to component bug, report it — do not patch unless user explicitly requests fixes.

---

## Execution Notes

1. **Order matters:** Run H-01 through H-11 sequentially on the same page load where possible
2. **Carousel state:** H-09 leaves carousel at end position; subsequent tests may need fresh page load
3. **Viewport restoration:** Always restore to 1280×800 after responsive tests
4. **Screenshot evidence:** Capture on any FAIL for debugging
5. **Timing:** Carousel animations require waits (use `browser_wait_for` or poll scroll position)

---

## Known Issues & Workarounds

1. **DECISIONS item 13:** Global JS consolidated into one module — script budget is 2 on Home, not more
2. **DECISIONS item 8:** Bridge icons are spans, not imgs — don't expect img elements
3. **Gallery count:** 16 carousel slides from gallery.yaml (not hardcoded)
4. **Stray characters:** DECISIONS item 3 removed trailing `:` and `"` — tests should NOT expect them

---

## Pass/Fail Summary Format

Each test appends one JSON line:

```json
{
  "id": "H-07",
  "tier": "current",
  "status": "PASS",
  "duration_s": 8,
  "steps": [
    {"tool": "browser_evaluate", "ok": true},
    {"tool": "browser_click", "ok": true}
  ],
  "evidence": {
    "accordionCount": 4,
    "openIndex": 2,
    "summaries": ["Community Outreach", "Knowledge Portal | IAVision", ...]
  },
  "screenshot": null
}
```

On FAIL: include screenshot path and detailed evidence of what was expected vs. actual.