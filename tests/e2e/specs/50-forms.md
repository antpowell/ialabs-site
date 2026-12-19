# Suite 50 — Forms Tests (Self-Hosted, Variant B)

**Tier:** current once `functions/api/forms/*` is deployed (T7)
**Suite:** F (Forms)
**Activating task:** T7
**Gate probe:** `main form[action="/api/forms/registration"]` exists on `/info/`
**Preconditions:** Production build served (7100 or UAT) with Pages Functions reachable

---

## Overview

Forms are self-hosted: every form POSTs same-origin to `/api/forms/<form>` (spec §10 + appendix A.5). No Formspree and no third-party form service is involved; no test ever submits to Buttondown or Square. Client enhancement lives in `src/scripts/formblock.ts`; without JS the native POST still reaches the function and receives a 303 redirect to the matching `/thanks/` page (§10.1).

Data sources: spec §10.1–§10.4 and appendix A.5/A.6, `src/data/events.yaml`, `db/schema.sql`, and DECISIONS.md for live-vs-spec deltas.

UAT host note: canonicals use `https://ialabshtx.org` until the cutover; suite N host expectations follow the same UAT host (see DECISIONS.md).

---

## Gate Probe (run first)

```js
(() => {
  const form = document.querySelector("main form[action=\"/api/forms/registration\"]");
  return { gated: !form, action: form ? form.getAttribute("action") : null };
})()
```

**If `gated === true`:** record `GATED(T7)` for suite F and skip the rest.

**If `gated === false`:** continue with F-01 through F-16.

---

## Interception Pattern (required before any submit test)

Same-origin submissions are intercepted by path, not by host. Attach the route before navigating to the form page.

### Success path
```js
await page.route("**/api/forms/**", route =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ ok: true, message: "Thank you for your response. ✨" }),
  }),
);
```

### Validation-error path
```js
await page.route("**/api/forms/**", route =>
  route.fulfill({
    status: 400,
    contentType: "application/json",
    body: JSON.stringify({ ok: false, errors: { email: "Enter a valid email address." } }),
  }),
);
```

### Rate-limit path
```js
await page.route("**/api/forms/**", route =>
  route.fulfill({
    status: 429,
    contentType: "application/json",
    body: JSON.stringify({ ok: false, message: "Too many submissions - please wait a minute and try again." }),
  }),
);
```

Remove route handlers after each test with `page.unroute("**/api/forms/**")`.

---

## Checks

| ID | Title | Steps | Expected |
|----|-------|-------|----------|
| F-01 | Registration form fields | Open `/info/`; read every `[name]` control inside `main form` | `family_name` text; `email` type=email; `phone` type=tel; `event` select; `adults` select 1–5; `children` select includes `10+`; `referral` select Social Media / News Network / Friend; `dietary`; `accommodations`; `comments` textarea; submit label `Submit` |
| F-02 | Required attributes | Check `required` on family_name, email, phone, event, adults, children | All six present; referral, dietary, accommodations, comments optional |
| F-03 | Event options from events.yaml | Read the `option` texts of the `event` select | Before 2024-04-12 each option reads `FANTASTIC FIFTH WARD CHALLENGE – APRIL 12, 2024 (2024-04-12)`; after that date the empty state `No upcoming events — use this form to contact us` renders instead |
| F-04 | HTML5 validation blocks empty submit | Clear the required fields; click Submit | No `/api/forms` request is made (no interception hit); the first invalid control is focused |
| F-05 | Inline field errors | Intercept 400; fill valid values; submit | `[data-formblock-error]` shows `Please fix the highlighted fields and try again.`; `[name=email]` has `aria-invalid=true`; `Enter a valid email address.` is adjacent to the field; the form stays visible |
| F-06 | Rate limit message | Intercept 429; submit | Error text `Too many submissions - please wait a minute and try again.` is shown; the form is not hidden |
| F-07 | Inline success panel | Intercept 200; fill valid values; submit | The form is hidden; `[data-formblock-success]` is visible with `Thank you for your response. ✨`; the panel has `role=status` and receives focus |
| F-08 | Honeypot is inert | Focus the page body; Tab through the form | The `_gotcha` control is not in the tab order (`tabindex=-1`), inside an `aria-hidden=true` container, and visually hidden |
| F-09 | Waiver form fields | Open `/liability-waiver/` | Legal heading text present; `first_name`, `last_name`, `email`, `signature` with placeholder `Type your full legal name`, `initials` with maxlength 4, `additional_participants` textarea; submit label `Send`; small print paragraph present exactly as spec §8.6 (curly apostrophe included) |
| F-10 | Waiver success | Intercept 200 on waiver submit | `Thank you for your response. ✨` is shown inline |
| F-11 | Resources form and success | Open `/resources/`; inspect fields; intercept 200 and submit | `name`, `email` (required), `steam_interest`; submit label `Yes, Please`; the success panel shows the message (a download button appears only when `PUBLIC_RESOURCES_DOWNLOAD_URL` was set at build time - Q6) |
| F-12 | No-JS native fallback | New context with `javaScriptEnabled: false`; open `/info/`; fill and submit | The navigator lands on `/thanks/registration/`, which serves the success message; the POST reaches the function (not intercepted) |
| F-13 | Thank-you pages | Visit `/thanks/registration/`, `/thanks/waiver/`, `/thanks/resources/` | 200; h1 `Thank you for your response. ✨`; a `Back to home` link resolves to `/` |
| F-14 | D1 record | After one real UAT submission run `npx wrangler d1 execute ialabs-forms --remote --command "SELECT form, payload, created_at, ip_hash FROM submissions ORDER BY id DESC LIMIT 1"` | One row; `form` matches; the payload JSON has the submitted keys; `ip_hash` is 64 hex chars; no raw IP stored |
| F-15 | CSP is same-origin only | `curl -I <origin>/info/` | CSP `form-action` is same-origin only and `formspree.io` appears nowhere in `form-action` or `connect-src` |
| F-16 | No third-party form action | Search the page HTML for `formspree` | Zero occurrences in markup, scripts or data attributes |

---

## Recording results

Append one row per check to `tests/e2e/results/latest.md` with columns `ID | Result | Evidence`. Use `GATED(T7)` when the gate fails and `SKIP(no function)` when the deploy has no `functions/` directory (a static preview).

Real submission check (F-14) uses the UAT deployment and the owner notification inbox; do not run it against a local preview without `.dev.vars`.
