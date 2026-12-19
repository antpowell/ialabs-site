// GET  /api/site/button-style - public live default button direction.
// POST /api/site/button-style - protected owner write. Body: { "style": "hover-rule" }.
// POST requires the Pages secret BUTTON_DEV_KEY as "Authorization: Bearer <key>".
import { getButtonStyle, isButtonStyle, setButtonStyle } from "../../_site-settings.js";

function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function sameSecret(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function suppliedKey(request) {
  const auth = request.headers.get("Authorization") || "";
  if (auth.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  return "";
}

async function handlePost(request, env) {
  const ownerKey = env && env.BUTTON_DEV_KEY;
  if (!ownerKey) {
    return json({ ok: false, message: "Publishing is not configured. Set BUTTON_DEV_KEY for the Pages project." }, 503);
  }
  if (!sameSecret(suppliedKey(request), ownerKey)) {
    return json({ ok: false, message: "Incorrect publish key." }, 401);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, message: "Invalid JSON body." }, 400);
  }
  if (!body || !isButtonStyle(body.style)) {
    return json({ ok: false, message: "Unknown button style." }, 400);
  }
  try {
    const style = await setButtonStyle(env, body.style);
    return json({ ok: true, style, message: "Live default updated." });
  } catch (error) {
    console.error("Button style write failed", error);
    return json({ ok: false, message: "Could not save the live default. Try again." }, 500);
  }
}

export async function onRequest(context) {
  const method = context.request.method;
  if (method === "GET") return json({ ok: true, style: await getButtonStyle(context.env) });
  if (method === "POST") return handlePost(context.request, context.env);
  return json({ ok: false, message: "Method not allowed." }, 405, { Allow: "GET, POST" });
}

