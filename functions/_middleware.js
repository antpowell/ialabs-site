// Applies the CSP and injects the live default button direction into HTML.
// The style is stored in D1 so an owner can change it without a new deployment.
import { getButtonStyle } from "./_site-settings.js";

function withButtonStyle(html, style) {
  const match = html.match(/<html\b[^>]*>/i);
  if (!match) return html;
  const tag = match[0];
  return html.replace(tag, tag.replace(/>$/, " data-button-style=\"" + style + "\">"));
}

export async function onRequest(context) {
  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.set(
    "Content-Security-Policy",
    "default-src \x27self\x27; img-src \x27self\x27 data:; script-src \x27self\x27 \x27unsafe-inline\x27; style-src \x27self\x27 \x27unsafe-inline\x27; font-src \x27self\x27; connect-src \x27self\x27; form-action \x27self\x27; frame-ancestors \x27none\x27; base-uri \x27self\x27; object-src \x27none\x27"
  );
  const contentType = (headers.get("Content-Type") || "").toLowerCase();
  if (!contentType.includes("text/html")) {
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }
  const style = await getButtonStyle(context.env);
  const html = await response.text();
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.delete("ETag");
  headers.set("Cache-Control", "no-store");
  return new Response(withButtonStyle(html, style), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

