// Unit checks for middleware security headers and caching preservation.
import { onRequest } from "../../functions/_middleware.js";

const results = [];
const check = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail: detail || "" });

const makeContext = (html) => ({
  env: {},
  next: async () =>
    new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=0, must-revalidate",
        ETag: '"abc123"',
      },
    }),
});

const html = '<!doctype html><html lang="en" data-button-style="focus-marks"><body>Hi</body></html>';
const res = await onRequest(makeContext(html));
const body = await res.text();
const csp = res.headers.get("Content-Security-Policy") || "";

check("CSP allows buttondown form-action", csp.includes("https://buttondown.com"));
check("CSP allows cloudflareinsights script", csp.includes("https://static.cloudflareinsights.com"));
check("HSTS header set", Boolean(res.headers.get("Strict-Transport-Security")));
check("Permissions-Policy header set", Boolean(res.headers.get("Permissions-Policy")));
check("Cache-Control preserved (not forced no-store)", res.headers.get("Cache-Control") === "public, max-age=0, must-revalidate");
check("ETag preserved", res.headers.get("ETag") === '"abc123"');
check("HTML body passed through unchanged", body === html);

// postSlug contract (mirrors src/data/posts.ts without requiring TS loader)
const postSlug = (id) => (id.endsWith(".md") ? id.slice(0, -3) : id);
check("postSlug strips .md", postSlug("led-light-lab.md") === "led-light-lab");
check("postSlug preserves slug without .md", postSlug("led-light-lab") === "led-light-lab");

const failed = results.filter((entry) => !entry.ok);
for (const entry of results) console.log((entry.ok ? "PASS " : "FAIL ") + entry.name + (entry.detail ? " — " + entry.detail : ""));
console.log(failed.length === 0 ? "ALL " + results.length + " CHECKS PASSED" : failed.length + " FAILED of " + results.length);
process.exitCode = failed.length === 0 ? 0 : 1;
