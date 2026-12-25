// Unit checks for the self-hosted forms (run with node). Exercises validation,
// IP hashing and the D1 SQL against node:sqlite mirroring SQLite on D1.
import { validate, hashIp } from "../../functions/api/forms/_lib.js";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const results = [];
function check(name, condition, detail) {
  results.push({ name, ok: Boolean(condition), detail: detail || "" });
}
function fd(entries) {
  const form = new FormData();
  for (const [key, value] of Object.entries(entries)) form.set(key, value);
  return form;
}

const base = {
  family_name: "Fifth Ward",
  email: "family@example.org",
  phone: "713-555-0100",
  adults: "2",
  children: "3",
  event: "FANTASTIC FIFTH WARD CHALLENGE – APRIL 12, 2024",
  referral: "Friend",
  comments: "Excited to attend!",
};

let r = validate("registration", fd(base));
check("registration valid payload", Object.keys(r.errors).length === 0 && r.payload.family_name === "Fifth Ward");
check("registration comments captured", r.payload.comments === "Excited to attend!");

r = validate("registration", fd({ email: "x" }));
check("missing required fields error", Boolean(r.errors.family_name) && Boolean(r.errors.email), JSON.stringify(r.errors));

r = validate("registration", fd({ ...base, email: "not-an-email" }));
check("email format rejected", Boolean(r.errors.email));

r = validate("registration", fd({ ...base, adults: "7" }));
check("adults enum rejected", Boolean(r.errors.adults));

r = validate("registration", fd({ family_name: "x", email: "a@b.co", phone: "1", adults: "1", children: "10+" }));
check("children 10+ accepted", !r.errors.children && r.payload.children === "10+");

r = validate("waiver", fd({ first_name: "A", last_name: "B", email: "a@b.co", signature: "A B", initials: "AB" }));
check("waiver valid", Object.keys(r.errors).length === 0);

r = validate("waiver", fd({ first_name: "A", last_name: "B", email: "a@b.co", signature: "A B", initials: "ABCDE" }));
check("initials too long rejected", Boolean(r.errors.initials));

r = validate("resources", fd({ email: "a@b.co", name: "Pat", steam_interest: "Robotics" }));
check("resources valid", Object.keys(r.errors).length === 0 && r.payload.steam_interest === "Robotics");

r = validate("resources", fd({}));
check("resources email required", Boolean(r.errors.email));

const h1 = await hashIp("203.0.113.7", "salt");
const h2 = await hashIp("203.0.113.7", "salt");
const h3 = await hashIp("203.0.113.7", "other-salt");
check("hash deterministic 64 hex", h1.length === 64 && [...h1].every((ch) => "0123456789abcdef".includes(ch)) && h1 === h2 && h1 !== h3);

const schemaPath = fileURLToPath(new URL("../../db/schema.sql", import.meta.url));
const db = new DatabaseSync(":memory:");
db.exec(readFileSync(schemaPath, "utf8"));
const insert = (form, ip, offset) =>
  db.prepare("INSERT INTO submissions (form, payload, ip_hash, created_at) VALUES (?, ?, ?, datetime(?, ?))")
    .run(form, "{}", ip, "now", offset);
insert("registration", "ip-a", "-0 seconds");
insert("registration", "ip-a", "-0 seconds");
insert("registration", "ip-a", "-5 minutes");
const recent = db
  .prepare("SELECT COUNT(*) AS n FROM submissions WHERE form = ? AND ip_hash = ? AND created_at >= datetime(?, ?)")
  .get("registration", "ip-a", "now", "-60 seconds");
check("rate limit counts only last 60s", Number(recent.n) === 2, "n=" + recent.n);
db.prepare("INSERT INTO submissions (form, payload, ip_hash) VALUES (?, ?, ?)").run("registration", "{}", "ip-b");
const row = db.prepare("SELECT id, form, created_at FROM submissions WHERE ip_hash = ?").get("ip-b");
check("insert row defaults created_at", Boolean(row.id) && Boolean(row.created_at) && row.form === "registration");
let rejected = false;
try {
  db.prepare("INSERT INTO submissions (form, payload, ip_hash) VALUES (?, ?, ?)").run("bogus", "{}", "ip-c");
} catch {
  rejected = true;
}
check("CHECK rejects unknown form", rejected);

const failed = results.filter((entry) => !entry.ok);
for (const entry of results) console.log((entry.ok ? "PASS " : "FAIL ") + entry.name + (entry.detail ? " — " + entry.detail : ""));
console.log(failed.length === 0 ? "ALL " + results.length + " CHECKS PASSED" : failed.length + " FAILED of " + results.length);
process.exitCode = failed.length === 0 ? 0 : 1;
