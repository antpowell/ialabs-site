// Shared handler for POST /api/forms/<form> (spec §10 + Variant B appendix A.5).
// Order of operations: honeypot drop, per-IP rate limit (5/min/form), validation
// mirroring the client constraints, parameterized D1 INSERT, then a best-effort
// Resend notification. The D1 row is the record of truth (§16 T1).
//
// Responses: fetch callers get JSON {ok:true,message} or {ok:false,errors};
// native no-JS posts get a 303 redirect to /thanks/<form>/ (§10.1).

const NOTIFY_EMAIL_DEFAULT = "Invisionautomation@outlook.com";
const FROM_EMAIL_DEFAULT = "IA LABS <onboarding@resend.dev>";
const RATE_LIMIT = 5;
const RATE_WINDOW_SECONDS = 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_USER_AGENT_LEN = 512;
const MAX_BODY_BYTES = 32768; // 32 KB — well above largest valid form

const SUCCESS_MESSAGE = "Thank you for your response. ✨";

export const VALIDATORS = {
  registration: {
    subject: "IA LABS — Event registration",
    thanksPath: "/thanks/registration/",
    required: ["family_name", "email", "phone", "adults", "children"],
    fields: {
      family_name: { label: "Family Name", max: 120 },
      email: { label: "Email", email: true, max: 254 },
      phone: { label: "Phone", max: 30 },
      event: { label: "What Event Are We Attending", max: 200 },
      adults: { label: "Number of Adults Attending", oneOf: ["1", "2", "3", "4", "5"] },
      children: {
        label: "Number of Children Attending",
        oneOf: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10+"],
      },
      referral: { label: "How did you hear about us", oneOf: ["Social Media", "News Network", "Friend"] },
      dietary: { label: "Dietary Restrictions or Food Allergies", max: 300 },
      accommodations: { label: "Special Accommodations Needed", max: 300 },
      comments: { label: "Additional Comments", max: 2000 },
    },
  },
  waiver: {
    subject: "IA LABS — Liability waiver",
    thanksPath: "/thanks/waiver/",
    required: ["first_name", "last_name", "email", "signature", "initials"],
    fields: {
      first_name: { label: "First Name", max: 120 },
      last_name: { label: "Last Name", max: 120 },
      email: { label: "Email", email: true, max: 254 },
      signature: { label: "Signature", max: 200 },
      initials: { label: "Initials", max: 4 },
      additional_participants: { label: "Additional Participants", max: 2000 },
    },
  },
  resources: {
    subject: "IA LABS — STEAM resource pack",
    thanksPath: "/thanks/resources/",
    required: ["email"],
    fields: {
      name: { label: "Name", max: 120 },
      email: { label: "Email", email: true, max: 254 },
      steam_interest: { label: "STEAM Interest", max: 200 },
    },
  },
};

export const FORM_KEYS = Object.keys(VALIDATORS);

export function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function validate(formKey, data) {
  const spec = VALIDATORS[formKey];
  const errors = {};
  const payload = {};
  for (const [name, rule] of Object.entries(spec.fields)) {
    const raw = data.get(name);
    const value = typeof raw === "string" ? raw.trim() : "";
    if (spec.required.includes(name) && value === "") {
      errors[name] = rule.label + " is required.";
      continue;
    }
    if (value === "") continue;
    if (rule.email && !EMAIL_RE.test(value)) {
      errors[name] = "Enter a valid email address.";
      continue;
    }
    if (rule.max && value.length > rule.max) {
      errors[name] = rule.label + " is too long (" + rule.max + " characters max).";
      continue;
    }
    if (rule.oneOf && !rule.oneOf.includes(value)) {
      errors[name] = rule.label + " must be one of the listed options.";
      continue;
    }
    payload[name] = value;
  }
  return { errors, payload };
}

export async function hashIp(ip, salt) {
  const data = new TextEncoder().encode(salt + ":" + ip);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function rateLimited(env, formKey, ipHash) {
  const row = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM submissions WHERE form = ? AND ip_hash = ? AND created_at >= datetime(?, ?)",
  )
    .bind(formKey, ipHash, "now", "-" + RATE_WINDOW_SECONDS + " seconds")
    .first();
  return row ? Number(row.n) >= RATE_LIMIT : false;
}

export async function storeRow(env, formKey, payload, ipHash, userAgent) {
  return env.DB.prepare(
    "INSERT INTO submissions (form, payload, ip_hash, user_agent) VALUES (?, ?, ?, ?)",
  )
    .bind(formKey, JSON.stringify(payload), ipHash, String(userAgent || "").slice(0, MAX_USER_AGENT_LEN))
    .run();
}

export async function sendNotification(env, formKey, payload) {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY is not set - notification skipped (row stored)");
    return;
  }
  const spec = VALIDATORS[formKey];
  const lines = Object.entries(payload).map(([key, value]) => spec.fields[key].label + ": " + value);
  const text =
    "New " + formKey + " submission" + "\n\n" + lines.join("\n") + "\n\nReceived: " + new Date().toISOString();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.FROM_EMAIL || FROM_EMAIL_DEFAULT,
      to: [env.NOTIFY_EMAIL || NOTIFY_EMAIL_DEFAULT],
      reply_to: payload.email || undefined,
      subject: spec.subject,
      text,
    }),
  });
  if (!response.ok) {
    console.error("Resend notification failed with status " + response.status + " for " + formKey);
  }
}

export async function handleSubmission(formKey, context) {
  const { request, env, waitUntil } = context;
  const spec = VALIDATORS[formKey];
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return json({ ok: false, message: "Cross-origin submission rejected." }, 403);
      }
    } catch {
      return json({ ok: false, message: "Invalid request origin." }, 403);
    }
  }
  const contentLength = Number(request.headers.get("Content-Length") || "0");
  if (contentLength > MAX_BODY_BYTES) {
    return json({ ok: false, message: "Submission payload too large." }, 413);
  }
  let data;
  try {
    data = await request.formData();
  } catch {
    return json({ ok: false, message: "Invalid submission." }, 400);
  }
  const wantsJson = (request.headers.get("Accept") || "").includes("application/json");
  const honeypot = String(data.get("_gotcha") || "").trim();
  const success = () =>
    wantsJson
      ? json({ ok: true, message: SUCCESS_MESSAGE })
      : Response.redirect(new URL(spec.thanksPath, request.url).toString(), 303);

  // Bots fill the hidden field: behave like success, store nothing, notify nobody.
  if (honeypot !== "") return success();

  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const salt = env.IP_HASH_SALT;
  if (!salt) {
    console.error("IP_HASH_SALT is not configured; refusing un-salted IP hash.");
    return json({ ok: false, message: "Form service is temporarily unavailable." }, 503);
  }
  const ipHash = await hashIp(ip, salt);
  if (await rateLimited(env, formKey, ipHash)) {
    return json({ ok: false, message: "Too many submissions - please wait a minute and try again." }, 429);
  }
  const { errors, payload } = validate(formKey, data);
  if (Object.keys(errors).length > 0) {
    return json({ ok: false, errors }, 400);
  }
  try {
    await storeRow(env, formKey, payload, ipHash, request.headers.get("User-Agent"));
  } catch (error) {
    console.error("D1 insert failed", error);
    return json({ ok: false, message: "Could not save your submission - please try again." }, 500);
  }
  const emailTask = sendNotification(env, formKey, payload).catch((error) =>
    console.error("Notification task failed", error),
  );
  if (typeof waitUntil === "function") {
    waitUntil(emailTask);
  } else {
    await emailTask;
  }
  return success();
}
