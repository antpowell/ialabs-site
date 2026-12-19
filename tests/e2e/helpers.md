# E2E Test Helpers — Canonical Assertion Snippets

This file contains reusable JavaScript assertion snippets for Playwright MCP execution. All assertions return data; the agent compares to expected values and records verdicts. Never use `alert` or side-effecting JS. One logical assertion per `eval`.

## Navigation & Header Tests

### N-02: Nav order and hrefs
```js
Array.from(document.querySelectorAll('.primary-nav ul a'))
  .map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href') }))
```

### N-03: aria-current check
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

### N-05: Social links validation
```js
(() => {
  const headerSocials = Array.from(document.querySelectorAll('header-socials a, .header-socials a'))
    .map(a => ({ href: a.href, target: a.target, rel: a.rel, ariaLabel: a.getAttribute('aria-label') }));
  
  const footerSocials = Array.from(document.querySelectorAll('footer-socials a, .footer-socials a'))
    .map(a => ({ href: a.href, target: a.target, rel: a.rel, ariaLabel: a.getAttribute('aria-label') }));
  
  return { headerSocials, footerSocials };
})()
```

### N-06: Footer contact info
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

### N-08: Copyright year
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

### N-10: Hamburger menu (mobile)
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

## Metadata & SEO Tests

### M-01: Page title
```js
document.title
```

### M-02: Canonical URL
```js
(() => {
  const canonical = document.querySelector('link[rel="canonical"]');
  return {
    href: canonical?.href,
    expected: `https://ialabshtx.org${location.pathname}`
  };
})()
```

### M-03: Open Graph tags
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

### M-04: Viewport and lang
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

### M-05: Static SEO files check
```js
// Run via browser_evaluate with fetch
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

## Home Page Tests

### H-01: Section order and headings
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

### H-02: Hero section
```js
(() => {
  const hero = document.querySelector('.hero');
  const heroLogo = document.querySelector('.hero-logo img');
  const ctas = Array.from(document.querySelectorAll('.hero .btn'));
  
  return {
    hasHeroImage: hero?.style.getPropertyValue('--hero-image') !== '',
    logoAlt: heroLogo?.alt,
    ctaCount: ctas.length,
    ctas: ctas.map(c => ({ text: c.textContent.trim(), href: c.href, target: c.target }))
  };
})()
```

### H-03: Stats grid
```js
(() => {
  const stats = Array.from(document.querySelectorAll('.stats-grid .stat'));
  
  return stats.map(s => ({
    value: s.querySelector('.stat-value')?.textContent.trim(),
    label: s.querySelector('.stat-label')?.textContent.trim()
  }));
})()
```

### H-04: Crisis band bullets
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

### H-05: Bridge cards
```js
(() => {
  const cards = Array.from(document.querySelectorAll('.bridge-card'));
  
  return cards.map(card => ({
    title: card.querySelector('h3')?.textContent.trim(),
    gap: card.querySelector('.bridge-gap')?.textContent.trim(),
    solution: card.querySelector('.bridge-solution')?.textContent.trim(),
    iconIsSpan: card.querySelector('.bridge-icon')?.tagName === 'SPAN'
  }));
})()
```

### H-06: Testimonials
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

### H-07: Accordions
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

### H-08/H-09: Carousel structure and behavior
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
    scrollLeft: track?.scrollLeft,
    scrollWidth: track?.scrollWidth,
    clientWidth: track?.clientWidth,
    allImgsLazy: slides.every(s => s.querySelector('img')?.loading === 'lazy'),
    allImgsHaveAlt: slides.every(s => s.querySelector('img')?.alt?.trim().length > 0)
  };
})()
```

### H-09a: Carousel aspect ratio constraint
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

**Validation logic:**
- All slides should have identical `slideWidth` and `slideHeight`
- `aspectRatio` should be "3 / 2" or compute to ~1.5
- `overflow` should be "hidden"
- `imgObjectFit` should be "cover"
- `hasEmptySpace` should be false for all slides

### H-09b: Carousel wrap-around navigation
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
1. Record initial state (should be atStart = true)
2. Click prev → wait 500ms → check atEnd = true (wrapped to last)
3. Click next → wait 500ms → check atStart = true (wrapped back to first)
4. Verify both buttons never have disabled = true

### H-09c: Carousel auto-rotation detection
```js
(() => {
  const track = document.querySelector('[data-carousel-track]');
  return {
    scrollLeft: track.scrollLeft,
    timestamp: Date.now()
  };
})()
```

**Auto-rotation test:**
1. Record position at T=0
2. Wait 6 seconds (longer than 5s AUTO_ROTATE_DELAY)
3. Record position at T=6s → should differ from T=0 by >50px
4. Hover over carousel → wait 2s → record position (should be unchanged)
5. Move mouse away → wait 6s → record position (should change again)

**Pause/resume validation:**
- `pausedDuringHover`: Math.abs(duringHover - beforeHover) < 5
- `resumedAfterLeave`: Math.abs(afterResume - duringHover) > 50

### H-11: Horizontal overflow check
```js
// Run at each viewport width (640, 768, 1024, 1280)
({ 
  w: innerWidth, 
  scrollW: document.documentElement.scrollWidth,
  pass: document.documentElement.scrollWidth <= innerWidth 
})
```

## About/Info/Waiver/Resources Tests

### W-01: About page structure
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

### W-03: About accordions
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

### W-06: Photo strip
```js
(() => {
  const strip = document.querySelector('.photo-strip');
  const imgs = Array.from(strip?.querySelectorAll('img') || []);
  
  return {
    count: imgs.length,
    allHaveAlt: imgs.every(img => img.alt?.trim().length > 0),
    allLazy: imgs.every(img => img.loading === 'lazy'),
    allHaveSrcset: imgs.every(img => img.srcset)
  };
})()
```

### W-07/W-08/W-09: No form until T7
```js
(() => {
  const main = document.querySelector('main');
  const forms = Array.from(main?.querySelectorAll('form') || []);
  
  return {
    hasForm: forms.length > 0,
    formCount: forms.length
  };
})()
```

## Accessibility Tests

### A-01: Image alt coverage
```js
Array.from(document.images)
  .filter(i => !i.alt || !i.alt.trim())
  .map(i => ({ src: i.src, alt: i.alt }))
```

### A-03: Landmark and heading sanity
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

### A-04: Contrast spot checks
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

## Performance Tests

### P-01: Script budget
```js
(() => {
  const scripts = Array.from(document.scripts);
  
  return {
    count: scripts.length,
    srcs: scripts.map(s => s.src || 'inline')
  };
})()
```

### P-03: HTML weight
```js
fetch(location.href)
  .then(r => r.text())
  .then(t => ({ bytes: t.length, pass: t.length < 51200 }))
```

### P-04: Lazy image coverage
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

## Discovery Mode Gate Probes

### T5 Blog gate (check for stub-note or post cards)
```js
({ 
  gated: !!document.querySelector('.stub-note') || 
          document.querySelectorAll('.post-card, [data-post]').length === 0 
})
```

### T6 Gallery gate (check for grid images)
```js
({ 
  gated: !!document.querySelector('.stub-note') ||
          document.querySelectorAll('.gallery-grid img, [data-lightbox] img').length === 0 
})
```

### T7 Forms gate (check for form in main)
```js
(() => {
  const main = document.querySelector('main');
  const forms = Array.from(main?.querySelectorAll('form') || []);
  
  return { gated: forms.length === 0 };
})()
```

### T8 Course gate (check for course page)
```js
// Navigate to /courses/ first, then check
({ 
  gated: location.pathname !== '/courses/' || 
          document.querySelectorAll('.course-card, [data-course]').length === 0 
})
```

## Form Interception Pattern (F suites only)

Use `browser_run_code_unsafe` before navigating to form pages:

```js
// Success path interception
await page.route('https://formspree.io/**', route =>
  route.fulfill({ 
    status: 200, 
    contentType: 'application/json', 
    body: '{"ok":true}' 
  })
);

// Error path variant
await page.route('https://formspree.io/**', route =>
  route.fulfill({ status: 500 })
);

// Would-fire detection (capture then abort)
let capturedRequest = null;
await page.route('https://formspree.io/**', route => {
  capturedRequest = route.request();
  route.abort();
});
```

## No-JS Context Pattern (A-02, F-07)

Use `browser_run_code_unsafe` to create fresh context:

```js
const context = await browser.newContext({ javaScriptEnabled: false });
const page = await context.newPage();
await page.goto('http://localhost:7100/');

// Extract content for assertions
const html = await page.content();
const h1Text = await page.locator('h1').textContent();

await context.close();
```

## Carousel Step Measurement

### Before/after click comparison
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

## Evidence Recording Format

Every test appends one JSON line:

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

Status values:
- `PASS`: Test assertions met
- `FAIL`: Test assertions failed (real defect or test mismatch)
- `GATED(Tn)`: Prerequisite task Tn not yet complete
- `BLOCKED(env)`: Environment issue prevents execution

## Rules Summary

1. Assertions return **data**, never side effects
2. One logical assertion per `eval` call
3. Never use `alert()`, `confirm()`, or DOM mutations in assertions
4. Always compare to expected values from repo data files (not hardcoded)
5. Record actual values in evidence for debugging
6. Screenshots required for all FAIL/GATED-ANOMALY results