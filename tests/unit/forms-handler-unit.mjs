// Handler-level checks for POST /api/forms/<form> using node:sqlite as a D1 stand-in.
import { onRequestPost } from "../../functions/api/forms/[form].js";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync(fileURLToPath(new URL("../../db/schema.sql", import.meta.url)), "utf8"));

const makeEnv = (overrides = {}) => ({
  DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...values) {
          return { first: () => stmt.get(...values), run: () => stmt.run(...values) };
        },
      };
    },
  },
  IP_HASH_SALT: "test-salt",
  ...overrides,
});

const context = (fields, options = {}) => {
  const body = new URLSearchParams(fields).toString();
  const request = new Request("https://ialabshtx.org/api/forms/" + (options.form || "registration"), {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      ...(options.json ? { Accept: "application/json" } : {}),
      ...(options.ip ? { "CF-Connecting-IP": options.ip } : {}),
      ...(options.origin ? { Origin: options.origin } : {}),
    },
    body,
  });
  return {
    request,
    env: makeEnv(options.envOverrides),
    waitUntil: () => {},
    params: { form: options.form || "registration" },
  };
};

const base = {
  family_name: "Fifth Ward",
  email: "family@example.org",
  phone: "713-555-0100",
  adults: "2",
  children: "3",
  event: "FANTASTIC FIFTH WARD CHALLENGE – APRIL 12, 2024",
};
const count = () => db.prepare("SELECT COUNT(*) AS n FROM submissions").get().n;
const results = [];
const check = (name, ok, detail) => results.push({ name, ok: Boolean(ok), detail: detail || "" });

let res = await onRequestPost(context(base, { json: true, ip: "198.51.100.1" }));
let data = await res.json();
check("valid fetch submission returns ok", res.status === 200 && data.ok === true, JSON.stringify(data));
check("valid submission stored once", count() === 1, "rows=" + count());

res = await onRequestPost(context({ ...base, _gotcha: "bot" }, { json: true, ip: "198.51.100.2" }));
data = await res.json();
check("honeypot fakes success", res.status === 200 && data.ok === true);
check("honeypot stores nothing", count() === 1, "rows=" + count());

res = await onRequestPost(context({ ...base, email: "nope" }, { json: true, ip: "198.51.100.3" }));
data = await res.json();
check("invalid payload returns 400 with field errors", res.status === 400 && Boolean(data.errors && data.errors.email));

res = await onRequestPost(context(base, { ip: "198.51.100.4" }));
check("native post redirects to thanks page", res.status === 303 && new URL(res.headers.get("Location")).pathname === "/thanks/registration/", "status=" + res.status);

for (let i = 0; i < 5; i += 1) {
  await onRequestPost(context(base, { json: true, ip: "198.51.100.5" }));
}
res = await onRequestPost(context(base, { json: true, ip: "198.51.100.5" }));
check("sixth request in a minute is 429", res.status === 429, "status=" + res.status);

res = await onRequestPost(context(base, { json: true, ip: "198.51.100.6", form: "bogus" }));
check("unknown form is 404", res.status === 404, "status=" + res.status);

res = await onRequestPost(context(base, { json: true, ip: "198.51.100.7", envOverrides: { IP_HASH_SALT: "" } }));
check("missing IP_HASH_SALT returns 503", res.status === 503, "status=" + res.status);

res = await onRequestPost(context(base, { json: true, ip: "198.51.100.8", origin: "https://evil.example" }));
check("cross-origin request returns 403", res.status === 403, "status=" + res.status);

const failed = results.filter((entry) => !entry.ok);
for (const entry of results) console.log((entry.ok ? "PASS " : "FAIL ") + entry.name + (entry.detail ? " — " + entry.detail : ""));
console.log(failed.length === 0 ? "ALL " + results.length + " CHECKS PASSED" : failed.length + " FAILED of " + results.length);
process.exitCode = failed.length === 0 ? 0 : 1;
