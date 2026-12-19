const STYLE_VALUES = ["signal-pill", "focus-marks", "hover-rule"];
const DEFAULT_STYLE = "focus-marks";
const STYLE_LABELS = {
  "signal-pill": "Pick A",
  "focus-marks": "Final direction",
  "hover-rule": "Last",
};
const DEV_KEY = "ia-button-dev";
const STYLE_KEY = "ia-button-direction";
const PANEL_KEY = "ia-button-dev-panel";
const API_URL = "/api/site/button-style";
const LOCAL_DEFAULT_KEY = "ia-button-local-default";
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);

function isButtonStyle(value) {
  return typeof value === "string" && STYLE_VALUES.includes(value);
}

function labelFor(value) {
  return STYLE_LABELS[value] || value;
}

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable (private mode, blocked cookies).
  }
}

async function loadPublicStyle() {
  try {
    const response = await fetch(API_URL, { headers: { Accept: "application/json" }, cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json();
    return data && data.ok && isButtonStyle(data.style) ? data.style : null;
  } catch {
    return null;
  }
}

export function isLocalHostname(hostname) {
  if (!hostname) return false;
  const host = hostname.toLowerCase();
  if (LOCAL_HOSTNAMES.has(host) || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  const parts = host.split(".").map(Number);
  if (parts.length !== 4 || !parts.every((part) => Number.isInteger(part) && part >= 0 && part <= 255)) return false;
  return parts[0] === 10 || parts[0] === 127 || (parts[0] === 192 && parts[1] === 168) || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) || (parts[0] === 169 && parts[1] === 254);
}
export function initButtonDevMode() {
  const panel = document.getElementById("button-dev");
  if (!panel) return;
  const isLocal = isLocalHostname(window.location.hostname);

  const root = document.documentElement;
  const params = new URLSearchParams(window.location.search);
  const devParam = (params.get("dev") || "").toLowerCase();
  const styleParam = params.get("style");
  const wantsOff = devParam === "0" || devParam === "off" || devParam === "false";
  const wantsOn = devParam === "buttons" || devParam === "1" || devParam === "true" || window.location.hash === "#dev";
  const radios = Array.from(panel.querySelectorAll("input[name=button-direction]"));
  const storedStyle = read(STYLE_KEY);
  const storedLocalDefault = read(LOCAL_DEFAULT_KEY);
  const liveOutput = panel.querySelector("[data-dev-live]");
  const liveLabel = panel.querySelector("[data-dev-live-label]");
  const publishButton = panel.querySelector("[data-dev-publish]");
  const publishCopy = panel.querySelector("[data-dev-publish-copy]");
  const confirmWrap = panel.querySelector("[data-dev-publish-confirm-wrap]");
  const confirmButton = panel.querySelector("[data-dev-publish-confirm]");
  const cancelButton = panel.querySelector("[data-dev-publish-cancel]");
  const keyInput = panel.querySelector("[data-dev-key]");
  const statusOutput = panel.querySelector("[data-dev-publish-status]");
  const confirmCopy = panel.querySelector("[data-dev-confirm-copy]");
  let publicStyle = isLocal && isButtonStyle(storedLocalDefault) ? storedLocalDefault : isButtonStyle(root.dataset.buttonStyle) ? root.dataset.buttonStyle : DEFAULT_STYLE;
  let style = isButtonStyle(styleParam) ? styleParam : isButtonStyle(storedStyle) ? storedStyle : publicStyle;
  let active = !wantsOff && (wantsOn || read(DEV_KEY) === "1");

  function setStatus(message, tone) {
    if (!statusOutput) return;
    statusOutput.textContent = message;
    if (tone) statusOutput.dataset.tone = tone;
    else delete statusOutput.dataset.tone;
  }

  function updatePublishCopy() {
    if (!publishCopy) return;
    publishCopy.textContent = isLocal
      ? "Set " + labelFor(style) + " (" + style + ") as the local default for this browser."
      : "Set " + labelFor(style) + " (" + style + ") as the live default for all visitors.";
  }

  function applyLocalModeCopy() {
    if (!isLocal) return;
    if (liveLabel) liveLabel.textContent = "Local default";
    if (publishButton) publishButton.textContent = "Set as local default";
    if (confirmButton) confirmButton.textContent = "Confirm local default";
    if (keyInput) keyInput.hidden = true;
    if (confirmCopy) confirmCopy.textContent = "This sets the button design as the default for this browser on localhost. No network request is made.";
  }
  function resetPublish() {
    if (confirmWrap) confirmWrap.hidden = true;
    if (publishButton) publishButton.hidden = false;
    if (confirmButton) confirmButton.disabled = false;
    if (keyInput) keyInput.value = "";
    setStatus("", "");
  }

  function renderLive() {
    if (liveOutput) liveOutput.textContent = labelFor(publicStyle) + " (" + publicStyle + ")" + (isLocal ? " is the local default" : " is live");
    updatePublishCopy();
  }

  function setStyle(next) {
    style = isButtonStyle(next) ? next : DEFAULT_STYLE;
    root.dataset.buttonStyle = style;
    write(STYLE_KEY, style);
    for (const radio of radios) radio.checked = radio.value === style;
    resetPublish();
    updatePublishCopy();
  }

  function setPanel(visible) {
    panel.hidden = !visible;
    write(PANEL_KEY, visible ? "1" : "0");
    if (!visible) resetPublish();
  }

  function leaveDevMode() {
    active = false;
    style = publicStyle;
    root.dataset.buttonStyle = publicStyle;
    panel.hidden = true;
    write(DEV_KEY, null);
    write(STYLE_KEY, null);
    write(PANEL_KEY, null);
    for (const radio of radios) radio.checked = radio.value === publicStyle;
    resetPublish();
    updatePublishCopy();
  }

  applyLocalModeCopy();
  if (wantsOff) {
    leaveDevMode();
  } else if (active) {
    setStyle(style);
    const panelWasHidden = read(PANEL_KEY) === "0" && !wantsOn;
    setPanel(!panelWasHidden);
    if (wantsOn) write(DEV_KEY, "1");
  } else {
    style = publicStyle;
    root.dataset.buttonStyle = publicStyle;
    for (const radio of radios) radio.checked = radio.value === publicStyle;
  }
  renderLive();

  panel.addEventListener("change", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.name === "button-direction" && isButtonStyle(target.value)) {
      setStyle(target.value);
    }
  });

  panel.querySelector("[data-dev-close]")?.addEventListener("click", () => {
    setPanel(false);
  });

  panel.querySelector("[data-dev-exit]")?.addEventListener("click", () => {
    leaveDevMode();
  });

  publishButton?.addEventListener("click", () => {
    if (confirmWrap) confirmWrap.hidden = false;
    publishButton.hidden = true;
    updatePublishCopy();
    if (!isLocal && keyInput) keyInput.focus();
    else if (confirmButton) confirmButton.focus();
  });

  cancelButton?.addEventListener("click", () => {
    resetPublish();
  });

  keyInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      publishSelected();
    }
  });

  confirmButton?.addEventListener("click", () => {
    publishSelected();
  });

  async function publishSelected() {
    if (isLocal) {
      publicStyle = style;
      write(LOCAL_DEFAULT_KEY, publicStyle);
      setStyle(publicStyle);
      renderLive();
      setStatus("Saved. " + labelFor(publicStyle) + " is now the local default for this browser.", "success");
      return;
    }
    if (!keyInput) return;
    const key = keyInput.value.trim();
    if (!key) {
      setStatus("Enter the publish key to confirm.", "error");
      keyInput.focus();
      return;
    }
    if (confirmButton) confirmButton.disabled = true;
    setStatus("Publishing...", "");
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({ style }),
      });
      let data = null;
      try { data = await response.json(); } catch { data = null; }
      if (!response.ok || !data || !data.ok || !isButtonStyle(data.style)) {
        setStatus((data && data.message) || "Could not publish (HTTP " + response.status + ").", "error");
        if (confirmButton) confirmButton.disabled = false;
        return;
      }
      publicStyle = data.style;
      setStyle(data.style);
      renderLive();
      setStatus("Published. " + labelFor(publicStyle) + " is now live for everyone.", "success");
    } catch {
      setStatus("Network error. Check your connection and try again.", "error");
      if (confirmButton) confirmButton.disabled = false;
    }
  }

  window.addEventListener("keydown", (event) => {
    if (!event.altKey || !event.shiftKey || event.code !== "KeyB") return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
    event.preventDefault();
    if (panel.hidden) {
      active = true;
      write(DEV_KEY, "1");
      setStyle(style);
      setPanel(true);
    } else {
      setPanel(false);
    }
  });

  if (!isLocal) {
    void loadPublicStyle().then((loaded) => {
      if (!loaded) return;
      publicStyle = loaded;
      renderLive();
      if (!active) {
        style = publicStyle;
        root.dataset.buttonStyle = publicStyle;
        for (const radio of radios) radio.checked = radio.value === publicStyle;
      }
    });
  }
}

