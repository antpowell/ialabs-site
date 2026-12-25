const STYLE_VALUES = ["signal-pill", "focus-marks", "hover-rule"];
const DEFAULT_STYLE = "focus-marks";
const DEV_KEY = "ia-ui-dev";
const STYLE_KEY = "ia-button-direction";
const PANEL_KEY = "ia-ui-dev-panel";
const LOGO_KEY = "ia-logo-option";
const LOGO_OPTIONS = {
  current: null,
  atom1to1: { icon: "/assets/img/logos/atom-1to1.svg", tag: "where mad scientists are happy" },
  orbital: { icon: "/assets/img/logos/orbital-mark.svg", tag: "STEM · Mentorship" },
  bridge: { icon: "/assets/img/logos/bridge-spark.svg", tag: "Bridging the Gap" },
  flask: { icon: "/assets/img/logos/mad-spark-flask.svg", tag: "Mad Scientists" },
  hex: { icon: "/assets/img/logos/hex-core.svg", tag: "Houston · EST. STEM" },
};
function isLogoOption(value) {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(LOGO_OPTIONS, value);
}
function isButtonStyle(value) {
  return typeof value === "string" && STYLE_VALUES.includes(value);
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

export function initUIDevMode() {
  const panel = document.getElementById("ui-dev");
  if (!panel) return;

  const root = document.documentElement;
  const params = new URLSearchParams(window.location.search);
  const devParam = (params.get("dev") || "").toLowerCase();
  const devPanelParam = (params.get("dev-panel") || params.get("devpanel") || "").toLowerCase();
  const styleParam = params.get("style");
  const wantsOff =
    devPanelParam === "0" || devPanelParam === "off" || devPanelParam === "false" ||
    devParam === "0" || devParam === "off" || devParam === "false";
  const wantsOn =
    devPanelParam === "true" || devPanelParam === "1" || devPanelParam === "on" ||
    devParam === "panel" || devParam === "buttons" || devParam === "1" || devParam === "true" ||
    window.location.hash === "#dev";
  const radios = Array.from(panel.querySelectorAll("input[name=button-direction]"));
  const logoRadios = Array.from(panel.querySelectorAll("input[name=logo-option]"));
  const logoParam = (params.get("logo") || "").toLowerCase();
  const storedLogo = read(LOGO_KEY);
  const siteLogoLink = document.querySelector(".site-logo");
  const origHeaderHTML = siteLogoLink ? siteLogoLink.innerHTML : null;
  const heroLogoImg = document.querySelector(".hero-logo");
  let heroSwapNode = null;
  let logoOption = isLogoOption(logoParam) ? logoParam : isLogoOption(storedLogo) ? storedLogo : "current";
  const storedStyle = read(STYLE_KEY);
  const siteDefault = isButtonStyle(root.dataset.buttonStyle) ? root.dataset.buttonStyle : DEFAULT_STYLE;
  let style = isButtonStyle(styleParam) ? styleParam : isButtonStyle(storedStyle) ? storedStyle : siteDefault;
  let active = !wantsOff && (wantsOn || read(DEV_KEY) === "1");

  function setLogo(next) {
    logoOption = isLogoOption(next) ? next : "current";
    write(LOGO_KEY, logoOption);
    for (const radio of logoRadios) radio.checked = radio.value === logoOption;
    const cfg = LOGO_OPTIONS[logoOption];
    if (siteLogoLink && origHeaderHTML !== null) {
      if (!cfg) {
        siteLogoLink.innerHTML = origHeaderHTML;
      } else {
        siteLogoLink.innerHTML =
          '<span class="dev-logo-lockup"><img src="' + cfg.icon + '" width="38" height="38" alt="IA LABS" />' +
          '<span class="dev-logo-word"><strong>IA LABS</strong><small>' + cfg.tag + "</small></span></span>";
      }
    }
    if (heroLogoImg) {
      if (!cfg) {
        heroLogoImg.hidden = false;
        if (heroSwapNode) {
          heroSwapNode.remove();
          heroSwapNode = null;
        }
      } else {
        heroLogoImg.hidden = true;
        if (!heroSwapNode) {
          heroSwapNode = document.createElement("div");
          heroSwapNode.className = "dev-hero-lockup";
          heroLogoImg.insertAdjacentElement("afterend", heroSwapNode);
        }
        heroSwapNode.innerHTML =
          '<img src="' + cfg.icon + '" width="72" height="72" alt="IA LABS" />' +
          '<span class="dev-logo-word"><strong>IA LABS</strong><small>' + cfg.tag + "</small></span>";
      }
    }
  }

  function setStyle(next) {
    style = isButtonStyle(next) ? next : siteDefault;
    root.dataset.buttonStyle = style;
    write(STYLE_KEY, style);
    for (const radio of radios) radio.checked = radio.value === style;
  }

  function setPanel(visible) {
    panel.hidden = !visible;
    write(PANEL_KEY, visible ? "1" : "0");
  }

  function leaveDevMode() {
    active = false;
    style = siteDefault;
    root.dataset.buttonStyle = siteDefault;
    setLogo("current");
    panel.hidden = true;
    write(DEV_KEY, null);
    write(STYLE_KEY, null);
    write(PANEL_KEY, null);
    write(LOGO_KEY, null);
    for (const radio of radios) radio.checked = radio.value === siteDefault;
  }

  if (wantsOff) {
    leaveDevMode();
  } else if (active) {
    setStyle(style);
    setLogo(logoOption);
    const panelWasHidden = read(PANEL_KEY) === "0" && !wantsOn;
    setPanel(!panelWasHidden);
    if (wantsOn) write(DEV_KEY, "1");
  } else {
    style = siteDefault;
    root.dataset.buttonStyle = siteDefault;
    setLogo("current");
    for (const radio of radios) radio.checked = radio.value === siteDefault;
  }


  panel.addEventListener("change", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.name === "button-direction" && isButtonStyle(target.value)) {
      setStyle(target.value);
    } else if (target instanceof HTMLInputElement && target.name === "logo-option" && isLogoOption(target.value)) {
      setLogo(target.value);
    }
  });

  panel.querySelector("[data-dev-close]")?.addEventListener("click", () => {
    setPanel(false);
  });

  panel.querySelector("[data-dev-exit]")?.addEventListener("click", () => {
    leaveDevMode();
  });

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
}

