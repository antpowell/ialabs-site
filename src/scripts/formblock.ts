// Progressive enhancement for FormBlock (§6.3, §10): submit via fetch and swap in
// the inline success panel. Without JS the form POSTs natively and the worker
// redirects to /thanks/<form>/ (§10.1). Only forms carrying data-formblock are
// intercepted, so the Buttondown newsletter form is unaffected.
const GENERIC_ERROR =
  "Something went wrong — please try again, or email us at Invisionautomation@outlook.com.";
const RATE_LIMIT_MESSAGE = "Too many submissions — please wait a minute and try again.";
const FIELD_ERROR_MESSAGE = "Please fix the highlighted fields and try again.";

interface SubmitResponse {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
}

function errorBox(form: HTMLFormElement): HTMLElement | null {
  return form.querySelector<HTMLElement>("[data-formblock-error]");
}

function clearErrors(form: HTMLFormElement): void {
  const box = errorBox(form);
  if (box) {
    box.textContent = "";
    box.hidden = true;
  }
  form.querySelectorAll("[aria-invalid=true]").forEach((element) => element.removeAttribute("aria-invalid"));
  form.querySelectorAll("[data-field-error]").forEach((element) => element.remove());
}

function showError(form: HTMLFormElement, message: string): void {
  const box = errorBox(form);
  if (!box) return;
  box.textContent = message;
  box.hidden = false;
}

function showFieldErrors(form: HTMLFormElement, errors: Record<string, string>): void {
  for (const [name, message] of Object.entries(errors)) {
    const control = form.querySelector<HTMLElement>(`[name="${name}"]`);
    if (!control) continue;
    control.setAttribute("aria-invalid", "true");
    const note = document.createElement("span");
    note.className = "formblock-field-error";
    note.setAttribute("data-field-error", name);
    note.textContent = message;
    control.after(note);
  }
  form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
}

async function submit(form: HTMLFormElement): Promise<void> {
  clearErrors(form);
  let response: Response;
  try {
    response = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
      credentials: "same-origin",
    });
  } catch {
    showError(form, GENERIC_ERROR);
    return;
  }
  const container = form.closest<HTMLElement>("[data-formblock-container]");
  const success = container?.querySelector<HTMLElement>("[data-formblock-success]") ?? null;
  let data: SubmitResponse | null = null;
  try {
    data = (await response.json()) as SubmitResponse;
  } catch {
    data = null;
  }
  if (response.ok && data?.ok === true) {
    form.hidden = true;
    if (success) {
      success.hidden = false;
      success.tabIndex = -1;
      success.focus();
    }
    return;
  }
  if (response.status === 429) {
    showError(form, data?.message || RATE_LIMIT_MESSAGE);
    return;
  }
  if (data?.errors && Object.keys(data.errors).length > 0) {
    showFieldErrors(form, data.errors);
    showError(form, FIELD_ERROR_MESSAGE);
    return;
  }
  showError(form, data?.message || GENERIC_ERROR);
}

const forms = Array.from(document.querySelectorAll<HTMLFormElement>("form[data-formblock]"));
for (const form of forms) {
  let busy = false;
  form.addEventListener("submit", (event) => {
    if (typeof fetch !== "function") return; // native fallback
    event.preventDefault();
    if (busy) return;
    busy = true;
    const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
    if (button) button.disabled = true;
    void submit(form).finally(() => {
      busy = false;
      if (button) button.disabled = false;
    });
  });
}
