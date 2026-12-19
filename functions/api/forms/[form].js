// POST /api/forms/<form> — thin router onto the shared handler (§10, A.5).
import { FORM_KEYS, handleSubmission, json } from "./_lib.js";

export const onRequestPost = async (context) => {
  const formKey = String(context.params.form || "");
  if (!FORM_KEYS.includes(formKey)) {
    return json({ ok: false, message: "Unknown form." }, 404);
  }
  return handleSubmission(formKey, context);
};

export const onRequestGet = () =>
  json({ ok: false, message: "Use POST to submit a form." }, 405, { Allow: "POST" });
