# Suite 40 — Gallery & Lightbox Tests (Planned Tier, Activates T6)

**Tier:** planned  
**Suite:** G (Gallery and lightbox)  
**Activating task:** T6  
**Gate probe:** Grid images exist on `/photo-gallery/` (no stub note, gallery grid present)  
**Preconditions:** Production build served on port 7100

---

## Overview

These tests are written now but run in **discovery mode**: if the prerequisite feature is absent (stub note exists / no gallery grid), record `GATED(T6)` and skip the remaining steps. Once T6 lands, switch this suite to `current`.

**Data sources:**
- `src/data/gallery.yaml` — 63 ordered images + 16 carousel selections (`dir: gallery|carousel`)
- Build spec §8.5 — Gallery page content specification
- DECISIONS.md items regarding gallery count (live is 63, not the spec's stale 65)

---

## Gate Probe (run first)

**Check:** Is `/photo-gallery/` ready, or still a stub?

```js
({ 
  gated: !!document.querySelector('.stub-note') ||
          document.querySelectorAll('.gallery-grid img, [data-lightbox] img').length === 0 
})
```

**If `gated === true`:** Record `GATED(T6)` for the entire suite G and skip all remaining tests.  
**If `gated === false`:** Proceed with G-01 through G-06.

---

## G-01: Grid Rendering

**Preconditions:** Navigate to `/photo-gallery/` (gate passed)  
**Steps:**
1. Count rendered images in the gallery grid
2. Assert count matches `gallery.yaml` (63 images with `dir: gallery`)
3. Verify images render in CSS grid layout
4. For each img, assert:
   - `loading="lazy"` attribute present
   - `decoding="async"` attribute present
   - srcset contains 400w/800w/1200w entries
   - alt text comes from `gallery.yaml` (placeholder alts are acceptable — owner will refine)

**Data source:** Read `src/data/gallery.yaml` before writing assertions. The test reads the YAML so it never goes stale.

**Assertion snippet:**
```js
(() => {
  const grid = document.querySelector('.gallery-grid, [data-gallery]');
  const imgs = Array.from(grid?.querySelectorAll('img') || []);
  
  return {
    count: imgs.length,
    images: imgs.map(img => ({
      src: img.src,
      alt: img.alt,
      loading: img.loading,
      decoding: img.decoding,
      hasSrcset: !!img.srcset,
      srcsetWidths: img.srcset?.match(/\d+w/g) || []
    })),
    allLazy: imgs.every(img => img.loading === 'lazy'),
    allAsync: imgs.every(img => img.decoding === 'async'),
    allHaveSrcset: imgs.every(img => !!img.srcset)
  };
})()
```

**Pass criteria:**
- Image count matches gallery.yaml (63)
- All images have `loading="lazy"` and `decoding="async"`
- All images have srcset with 400/800/1200w variants
- Alt text present (placeholder alts acceptable)

---

## G-02: Lightbox Open

**Preconditions:** Gallery grid visible  
**Steps:**
1. Click the first thumbnail
2. Assert overlay appears with `role="dialog"` and `aria-modal="true"`
3. Verify full-size image is visible with matching alt text
4. Check that `document.body` scroll is locked (computed `overflow: hidden`)

**Assertion snippet:**
```js
(() => {
  const dialog = document.querySelector('[role="dialog"], .lightbox, .modal');
  const bodyStyle = getComputedStyle(document.body);
  
  return {
    hasDialog: !!dialog,
    isModal: dialog?.getAttribute('aria-modal') === 'true',
    dialogRole: dialog?.getAttribute('role'),
    bodyOverflow: bodyStyle.overflow,
    scrollLocked: bodyStyle.overflow === 'hidden'
  };
})()
```

**Pass criteria:**
- Dialog element exists with correct ARIA attributes
- Full-size image visible
- Body scroll is locked (`overflow: hidden`)

---

## G-03: Keyboard Navigation

**Preconditions:** Lightbox open  
**Steps:**
1. Press `ArrowRight` → assert image src changes (next image)
2. Press `ArrowLeft` → assert image src changes back (previous image)
3. Press `Esc` → assert lightbox closes
4. Verify scroll is restored (body overflow no longer hidden)
5. Assert focus returns to the originating thumbnail

**Implementation:** Use `browser_press_key` for each key press, then evaluate state between presses.

**Assertion snippet (after each key):**
```js
(() => {
  const dialog = document.querySelector('[role="dialog"]');
  const currentImg = dialog?.querySelector('img');
  
  return {
    isOpen: !!dialog && getComputedStyle(dialog).display !== 'none',
    currentSrc: currentImg?.src,
    currentAlt: currentImg?.alt
  };
})()
```

**Focus restoration check:**
```js
(() => {
  const activeEl = document.activeElement;
  
  return {
    focusedTag: activeEl?.tagName,
    isThumbnail: activeEl?.closest('.gallery-grid') !== null,
    hasDataLightbox: activeEl?.hasAttribute('data-lightbox')
  };
})()
```

**Pass criteria:**
- Arrow keys navigate between images (src changes)
- Esc closes the lightbox
- Scroll restored after close
- Focus returns to originating thumbnail

---

## G-04: Focus Trap

**Preconditions:** Lightbox open  
**Steps:**
1. Press `Tab` repeatedly (10+ times)
2. Assert `activeElement` never escapes to page behind the dialog
3. Verify focus cycles within dialog elements only

**Assertion snippet:**
```js
(() => {
  const activeEl = document.activeElement;
  const dialog = document.querySelector('[role="dialog"]');
  
  return {
    isInsideDialog: dialog?.contains(activeEl),
    activeTag: activeEl?.tagName,
    activeText: activeEl?.textContent?.substring(0, 50)
  };
})()
```

**Pass criteria:**
- All Tab presses keep focus inside the dialog
- Focus cycles through dialog elements (close button, prev/next, etc.)
- No focus escape to background page

---

## G-05: Lazy Loading Network Verification

**Preconditions:** Fresh page load of `/photo-gallery/`  
**Steps:**
1. Monitor network requests on initial load
2. Assert only in-viewport grid images are requested initially
3. Scroll down the page
4. Verify more images load as they enter viewport

**Implementation:** Use `browser_network_requests` filtered for image assets. Compare request count before and after scrolling.

**Pass criteria:**
- Initial load requests only visible images (not all 63)
- Scrolling triggers additional image loads
- No console errors during lazy loading

---

## G-06: Last/First Wrap Behavior

**Preconditions:** Lightbox open, navigated to first or last image  
**Steps:**
1. Navigate to the first image (press ArrowLeft multiple times or jump to start)
2. Press `ArrowLeft` again → record actual behavior (clamps or wraps)
3. Navigate to the last image
4. Press `ArrowRight` again → record actual behavior

**Note:** This test documents implementation behavior. FAIL only if navigation is broken or lost. Record what actually happens (clamp at ends vs. wrap around).

**Assertion snippet:**
```js
(() => {
  const dialog = document.querySelector('[role="dialog"]');
  const currentImg = dialog?.querySelector('img');
  const allImgs = Array.from(document.querySelectorAll('.gallery-grid img'));
  
  const currentIndex = allImgs.findIndex(img => img.src === currentImg?.src);
  
  return {
    isOpen: !!dialog,
    currentIndex,
    totalImages: allImgs.length,
    isFirst: currentIndex === 0,
    isLast: currentIndex === allImgs.length - 1
  };
})()
```

**Pass criteria:**
- Navigation doesn't break at boundaries
- Behavior is consistent (either always clamps or always wraps)
- Record actual behavior in evidence for documentation

---

## Discovery Mode Execution Pattern

For suite G:

1. **Navigate to `/photo-gallery/`**
2. **Run gate probe** (first eval call)
3. **If gated:** Record `GATED(T6)` status, skip all remaining tests in suite
4. **If not gated:** Execute full test sequence G-01 through G-06

**Example result entry for gated suite:**

```json
{
  "id": "G-01",
  "tier": "planned",
  "status": "GATED(T6)",
  "duration_s": 2,
  "steps": [
    {"tool": "browser_evaluate", "ok": true, "result": {"gated": true}}
  ],
  "evidence": {
    "gateProbeResult": true,
    "reason": "Stub-note present or no gallery grid images found"
  },
  "screenshot": null
}
```

---

## Activation Checklist (When T6 Lands)

Before switching suite G to `current`:

- [ ] Gallery page renders all 63 images from `gallery.yaml`
- [ ] Lightbox component implemented with proper ARIA attributes
- [ ] Keyboard navigation working (arrows + Esc)
- [ ] Focus trap implemented correctly
- [ ] Lazy loading configured and tested
- [ ] All verbatim copy strings verified against spec §8.5
- [ ] Owner has refined placeholder alt texts (optional — test accepts placeholders)

After activation:
- Remove gate probes from this suite
- Move to current tier execution order
- Re-run full test suite to confirm no regressions

---

## Known Issues & Notes

1. **Gallery count:** Live site has 63 images, not the spec's stale 65 (DECISIONS.md T2 entry)
2. **Placeholder alts:** All 63 gallery alts are auto-generated placeholders ("IA LABS STEAM program photo N") — owner to refine in `src/data/gallery.yaml`
3. **Image variants:** Each image has 3 widths (400w/800w/1200w) from T2 extraction
4. **Lightbox implementation:** Will be built in T6 using vanilla JS (no dependencies per §2 allowlist)
5. **Focus management:** Critical for accessibility — must trap focus and restore on close

---

## Pass/Fail Summary Format

Same as current tier tests:

```json
{
  "id": "G-02",
  "tier": "planned",
  "status": "PASS|FAIL|GATED(T6)",
  "duration_s": 8,
  "steps": [
    {"tool": "browser_click", "ok": true},
    {"tool": "browser_evaluate", "ok": true}
  ],
  "evidence": {
    "hasDialog": true,
    "isModal": true,
    "scrollLocked": true
  },
  "screenshot": null
}
```

On FAIL after gate passes: capture screenshot and detailed evidence.  
On GATED: no screenshot needed (expected state).

---

## Component Dependencies

This suite tests components to be built in T6:

- Gallery grid layout (CSS Grid)
- Lightbox overlay component (vanilla JS)
- Keyboard event handlers
- Focus management utilities
- Lazy loading integration with `src/data/images.ts`

**No source modifications allowed during test execution.** If a test fails due to component bug, report it — do not patch unless user explicitly requests fixes.