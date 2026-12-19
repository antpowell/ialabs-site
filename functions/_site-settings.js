// Shared site settings stored in D1 (live default button direction).
export const BUTTON_STYLES = ["signal-pill", "focus-marks", "hover-rule"];
export const DEFAULT_BUTTON_STYLE = "focus-marks";
export const BUTTON_SETTING_KEY = "button_style";

export function isButtonStyle(value) {
  return typeof value === "string" && BUTTON_STYLES.includes(value);
}

export async function getButtonStyle(env) {
  if (!env || !env.DB) return DEFAULT_BUTTON_STYLE;
  try {
    const row = await env.DB.prepare("SELECT value FROM site_settings WHERE key = ?").bind(BUTTON_SETTING_KEY).first();
    return isButtonStyle(row && row.value) ? row.value : DEFAULT_BUTTON_STYLE;
  } catch (error) {
    const message = String((error && error.message) || "");
    if (!message.includes("no such table")) console.error("Button style read failed", error);
    return DEFAULT_BUTTON_STYLE;
  }
}

export async function setButtonStyle(env, style) {
  if (!env || !env.DB) throw new Error("D1 binding DB is not configured.");
  const next = isButtonStyle(style) ? style : DEFAULT_BUTTON_STYLE;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS site_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
  await env.DB.prepare("INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP").bind(BUTTON_SETTING_KEY, next).run();
  return next;
}

