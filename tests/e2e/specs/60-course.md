# Suite 60 — Course Tests (Planned Tier, Activates T8)

**Tier:** planned  
**Suite:** C (Course and lessons)  
**Activating task:** T8  
**Gate probe:** `/courses/` returns 200 with course card present  
**Preconditions:** Production build served on port 7100

---

## Overview

These tests are written now but run in **discovery mode**: if the prerequisite feature is absent (route 404 / no course card), record `GATED(T8)` and skip remaining steps. Once T8 lands, switch this suite to `current`.

**Critical context from DECISIONS.md:**
- Lesson bodies don't exist yet — T8 builds from outline notes in `originals/manifest/lesson-inventory.json`
- Owner may supply real lesson content later
- Course has 4 zones, 8 lessons, 4 quizzes per inventory
- No accounts/LMS (retired Tutor LMS) — no login/register/dashboard links

**Data sources:**
- `src/content/courses/stem-explorers/index.md` — Course description + YouTube facade
- `originals/manifest/lesson-inventory.json` — Lesson structure (if accessible)
- Build spec §9.2 — Course page specification

---

## Gate Probe (run first)

**Check:** Does `/courses/` exist with a course card?

```js
// Navigate to /courses/ first, then check
({ 
  gated: location.pathname !== '/courses/' || 
          document.querySelectorAll('.course-card, [data-course]').length === 0 
})
```

**If `gated === true`:** Record `GATED(T8)` for the entire suite C, skip all remaining tests.  
**If `gated === false`:** Proceed with C-01 through C-07.

---

## C-01: Catalog Page

**Preconditions:** Navigate to `/courses/` (gate passed)  
**Steps:**
1. Assert page loads (non-404)
2. Count course cards (expect exactly 1 for STEM Explorers)
3. Verify full course title present
4. Check lesson count displayed
5. Find `Enroll Course` button → assert href = `/courses/stem-explorers/`

**Assertion snippet:**
```js
(() => {
  const cards = Array.from(document.querySelectorAll('.course-card, [data-course]'));
  
  return {
    cardCount: cards.length,
    courses: cards.map(card => ({
      title: card.querySelector('h2, h3')?.textContent.trim(),
      lessonCount: card.textContent.match(/\d+\s+lessons?/i)?.[0],
      enrollHref: card.querySelector('a[href*="/courses/"]')?.href
    }))
  };
})()
```

**Pass criteria:**
- Exactly 1 course card (STEM Explorers)
- Title and lesson count displayed
- Enroll button routes to course detail page

---

## C-02: Course Detail Page

**Preconditions:** Navigate to `/courses/stem-explorers/`  
**Steps:**
1. Verify intro content renders
2. Find YouTube **facade** (thumbnail + outbound link; **NO iframe**)
3. Assert lesson list ordered by `order` field from inventory
4. Count lessons (expect 8) and quizzes (expect 4)
5. Find enroll email form (Buttondown tag `enroll-stem-explorers`)
6. Submit with interception → verify success text: `You're enrolled — pick a lesson below to start!`

**Important:** YouTube must be facade only (no iframe embed). This was a T2 decision per DECISIONS.md.

**Assertion snippet (YouTube facade check):**
```js
(() => {
  const iframes = Array.from(document.querySelectorAll('iframe'));
  const youtubeLinks = Array.from(document.querySelectorAll('a[href*="youtube.com"], a[href*="youtu.be"]'));
  const videoThumbnails = Array.from(document.querySelectorAll('[data-video-facade], .video-thumbnail img'));
  
  return {
    hasIframe: iframes.length > 0,
    iframeCount: iframes.length,
    youtubeLinkCount: youtubeLinks.length,
    thumbnailCount: videoThumbnails.length,
    isFacadeOnly: iframes.length === 0 && (youtubeLinks.length > 0 || videoThumbnails.length > 0)
  };
})()
```

**Lesson list assertion:**
```js
(() => {
  const lessons = Array.from(document.querySelectorAll('.lesson-item, [data-lesson]'));
  
  return {
    lessonCount: lessons.length,
    lessons: lessons.map((l, i) => ({
      order: i + 1,
      title: l.querySelector('h3, .lesson-title')?.textContent.trim(),
      href: l.querySelector('a')?.href,
      hasQuiz: !!l.querySelector('[data-quiz], .quiz-badge')
    }))
  };
})()
```

**Enroll form (with interception):**
```js
// Set up interception first via browser_run_code_unsafe
await page.route('https://buttondown.com/**', route =>
  route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' })
);

// Then fill and submit form
const successMsg = document.querySelector('[role="status"], .success-message');
```

**Pass criteria:**
- No iframes (YouTube facade only)
- 8 lessons + 4 quizzes in correct order
- Enroll form functional with intercepted submission
- Success message displays correctly

---

## C-03: Lesson Chrome (Per-Lesson Page Structure)

**Preconditions:** Navigate to any lesson page (e.g., `/courses/stem-explorers/lesson-1/`)  
**Steps:**
1. Verify lesson content renders
2. Check prev/next navigation links present
3. Find `Mark complete` checkbox
4. Locate progress bar element
5. Assert note text: `Progress is saved on this device only.`

**Assertion snippet:**
```js
(() => {
  const main = document.querySelector('main');
  const prevLink = main?.querySelector('a[rel="prev"], .prev-lesson');
  const nextLink = main?.querySelector('a[rel="next"], .next-lesson');
  const completeCheckbox = main?.querySelector('input[type="checkbox"][name*="complete"], [data-mark-complete]');
  const progressBar = main?.querySelector('.progress-bar, [role="progressbar"]');
  const deviceNote = Array.from(main?.querySelectorAll('p, small') || [])
    .find(p => p.textContent.includes('Progress is saved on this device only.'));
  
  return {
    hasContent: !!main?.textContent.trim(),
    hasPrevLink: !!prevLink,
    hasNextLink: !!nextLink,
    hasCompleteCheckbox: !!completeCheckbox,
    hasProgressBar: !!progressBar,
    hasDeviceNote: !!deviceNote
  };
})()
```

**Pass criteria:**
- All chrome elements present on each lesson page
- Navigation links work (prev/next)
- Checkbox and progress bar visible
- Device-only note displayed

---

## C-04: Progress Persistence (localStorage)

**Preconditions:** On a lesson page  
**Steps:**
1. Check initial state (lesson 1 not completed)
2. Click `Mark complete` checkbox for lesson 1
3. Verify localStorage key matches shape: `{"stem-explorers":{"completed":[...]}}`
4. Reload page → assert checkbox still checked
5. Verify progress bar shows 1/total
6. Mark all lessons complete → verify progress bar = 100%

**Implementation:** Use `browser_evaluate` to read/write localStorage

**Assertion snippet (check localStorage):**
```js
(() => {
  const storageKey = '***'; // Or whatever key the implementation uses
  const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
  
  return {
    hasStorageData: Object.keys(data).length > 0,
    courseData: data['stem-explorers'],
    completedCount: data['stem-explorers']?.completed?.length || 0
  };
})()
```

**Checkbox state after reload:**
```js
(() => {
  const checkbox = document.querySelector('input[type="checkbox"][name*="complete"]');
  
  return {
    isChecked: checkbox?.checked,
    progressText: document.querySelector('.progress-text')?.textContent.trim()
  };
})()
```

**Pass criteria:**
- localStorage persists completion state
- Checkbox remains checked after reload
- Progress bar updates correctly (1/N, then N/N)
- Data shape matches expected JSON structure

---

## C-05: Progress Isolation

**Preconditions:** Multiple lessons marked complete  
**Steps:**
1. Mark lesson 1 and lesson 3 complete
2. Navigate to lesson 2 → assert its checkbox is unchecked
3. Go back to lesson 1 → uncheck it
4. Verify progress decrements (from 2/total to 1/total)
5. Confirm lesson 3 remains checked

**Assertion snippet:**
```js
(() => {
  const storageKey = '***'; // Adjust as needed
  const data = JSON.parse(localStorage.getItem(storageKey) || '{}');
  const completed = data['stem-explorers']?.completed || [];
  
  return {
    completedLessons: completed,
    totalCompleted: completed.length
  };
})()
```

**Pass criteria:**
- Progress isolated per lesson (not shared incorrectly)
- Unchecking decrements progress correctly
- Other lessons unaffected

---

## C-06: No Accounts (Retired LMS Cross-Check)

**Preconditions:** Any course/lesson page  
**Steps:**
1. Search entire page HTML for login/register/dashboard links
2. Assert zero occurrences of account-related UI
3. Cross-check against D-01 redirect rules (retired LMS URLs should 301 to `/courses/`)

**Note:** This validates that the old Tutor LMS system is fully retired.

**Assertion snippet:**
```js
(() => {
  const html = document.documentElement.outerHTML.toLowerCase();
  
  return {
    hasLoginLink: html.includes('login') || html.includes('log-in') || html.includes('sign-in'),
    hasRegisterLink: html.includes('register') || html.includes('sign-up'),
    hasDashboardLink: html.includes('dashboard'),
    hasAccountLink: html.includes('my-account') || html.includes('account')
  };
})()
```

**Pass criteria:**
- No login/register/dashboard links anywhere
- Clean slate from retired LMS

---

## C-07: Search Integration (After T5+T8)

**Preconditions:** Both T5 (blog/search) and T8 (course) active  
**Steps:**
1. Navigate to `/iavision/` (or search page)
2. Type `STEM Explorers` in search box
3. Assert course appears in results
4. Click result → verify navigation to `/courses/stem-explorers/`

**Note:** This test gated until both T5 and T8 are complete. For now, just document that it will work when both land.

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
- STEM Explorers course appears in search results
- Clicking navigates to correct course page

---

## Discovery Mode Execution Pattern

For suite C:

1. **Navigate to `/courses/`**
2. **Run gate probe** (first eval call)
3. **If gated:** Record `GATED(T8)` status, skip all remaining tests in suite
4. **If not gated:** Execute full test sequence C-01 through C-07

**Example result entry for gated suite:**

```json
{
  "id": "C-01",
  "tier": "planned",
  "status": "GATED(T8)",
  "duration_s": 2,
  "steps": [
    {"tool": "browser_evaluate", "ok": true, "result": {"gated": true}}
  ],
  "evidence": {
    "gateProbeResult": true,
    "reason": "Route /courses/ returns 404 or no course cards found"
  },
  "screenshot": null
}
```

---

## Activation Checklist (When T8 Lands)

Before switching suite C to `current`:

- [ ] `/courses/` catalog page implemented with course card
- [ ] `/courses/stem-explorers/` detail page built from content collection
- [ ] YouTube facade implemented (no iframes)
- [ ] 8 lesson pages + 4 quiz pages created from outline notes
- [ ] LessonChrome component with prev/next, mark complete, progress bar
- [ ] localStorage progress persistence working
- [ ] Enroll form integrated with Buttondown (tag `enroll-stem-explorers`)
- [ ] All verbatim copy strings verified against spec §9.2
- [ ] Owner has reviewed lesson content (or accepted outline-based version)

After activation:
- Remove gate probes from this suite
- Move to current tier execution order
- Re-run full test suite to confirm no regressions
- Update C-07 to actually test search integration (requires T5 also active)

---

## Known Issues & Notes

1. **Lesson bodies don't exist:** T8 builds from outline notes in `lesson-inventory.json`. Owner may supply real content later.
2. **No accounts:** Old Tutor LMS fully retired — no login/register/dashboard anywhere
3. **YouTube facade:** Must be thumbnail + outbound link, never iframe (T2 decision)
4. **Progress storage:** Client-side only (localStorage), not synced to server
5. **Quiz structure:** 4 quizzes distributed across 8 lessons (check inventory for exact placement)
6. **Buttondown integration:** Enroll form uses Buttondown API with specific tag

---

## Pass/Fail Summary Format

Same as current tier tests:

```json
{
  "id": "C-04",
  "tier": "planned",
  "status": "PASS|FAIL|GATED(T8)",
  "duration_s": 20,
  "steps": [
    {"tool": "browser_click", "ok": true},
    {"tool": "browser_evaluate", "ok": true},
    {"tool": "browser_navigate", "ok": true},
    {"tool": "browser_evaluate", "ok": true}
  ],
  "evidence": {
    "hasStorageData": true,
    "completedCount": 1,
    "isCheckedAfterReload": true,
    "progressText": "1 of 8 lessons complete"
  },
  "screenshot": null
}
```

On FAIL after gate passes: capture screenshot and detailed evidence.  
On GATED: no screenshot needed (expected state).

---

## Component Dependencies

This suite tests components to be built in T8:

- Course catalog page (`/courses/index.astro`)
- Course detail page (`/courses/stem-explorers/index.astro`)
- Lesson pages (dynamic routes or generated from content collection)
- LessonChrome component (navigation, progress tracking)
- Progress management utility (localStorage wrapper)
- Enroll form integration

**No source modifications allowed during test execution.** If a test fails due to component bug, report it — do not patch unless user explicitly requests fixes.