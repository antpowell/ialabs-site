// T6 — Lightbox behavior (spec §8.5). Vanilla JS, no dependencies (§2).
// - Opens from any [data-lightbox] thumbnail inside [data-gallery].
// - Full-size source = the thumb data-full attribute (1200w WebP variant).
// - Navigation wraps around (last photo → first); documented in DECISIONS.md.
// - Esc closes; ArrowLeft/ArrowRight navigate; Tab is trapped inside the dialog.
// - Body scroll locks while open; focus returns to the originating thumbnail.

interface ThumbData {
  button: HTMLElement;
  full: string;
  alt: string;
}

const overlay = document.querySelector<HTMLElement>("[data-lightbox-overlay]");
const grid = document.querySelector<HTMLElement>("[data-gallery]");
const img = overlay?.querySelector<HTMLImageElement>("[data-lightbox-img]");
const caption = overlay?.querySelector<HTMLElement>("[data-lightbox-caption]");
const closeButton = overlay?.querySelector<HTMLButtonElement>("[data-lightbox-close]");
const prevButton = overlay?.querySelector<HTMLButtonElement>("[data-lightbox-prev]");
const nextButton = overlay?.querySelector<HTMLButtonElement>("[data-lightbox-next]");

if (overlay && grid && img && caption && closeButton && prevButton && nextButton) {
  const thumbs: ThumbData[] = Array.from(
    grid.querySelectorAll<HTMLElement>("[data-lightbox]"),
  ).map((button) => ({
    button,
    full: button.dataset.full ?? "",
    alt: button.dataset.alt ?? "",
  }));
  let current = -1;
  let lastFocused: HTMLElement | null = null;
  let previousOverflow = "";
  function show(index: number): void {
    if (thumbs.length === 0) return;
    current = ((index % thumbs.length) + thumbs.length) % thumbs.length;
    const thumb = thumbs[current];
    img!.src = thumb.full;
    img!.alt = thumb.alt;
    caption!.textContent = "Photo " + (current + 1) + " of " + thumbs.length;
  }

  function open(index: number): void {
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    show(index);
    overlay!.hidden = false;
    document.body.classList.add("lightbox-open");
    closeButton!.focus();
  }

  function close(): void {
    overlay!.hidden = true;
    document.body.classList.remove("lightbox-open");
    document.body.style.overflow = previousOverflow;
    current = -1;
    if (lastFocused) lastFocused.focus();
  }

  function trapTab(event: KeyboardEvent): void {
    const focusables = [closeButton, prevButton, nextButton];
    const position = focusables.indexOf(document.activeElement as HTMLButtonElement);
    event.preventDefault();
    if (event.shiftKey) {
      const target = position <= 0 ? focusables.length - 1 : position - 1;
      focusables[target]!.focus();
    } else {
      const target = position === focusables.length - 1 || position === -1 ? 0 : position + 1;
      focusables[target]!.focus();
    }
  }
  grid.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-lightbox]");
    if (!target) return;
    const index = thumbs.findIndex((thumb) => thumb.button === target);
    if (index >= 0) open(index);
  });

  overlay.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).closest("[data-lightbox-close]")) close();
  });

  prevButton.addEventListener("click", () => show(current - 1));
  nextButton.addEventListener("click", () => show(current + 1));

  document.addEventListener("keydown", (event) => {
    if (overlay.hidden) return;
    if (event.key === "Escape") {
      close();
    } else if (event.key === "ArrowRight") {
      show(current + 1);
    } else if (event.key === "ArrowLeft") {
      show(current - 1);
    } else if (event.key === "Tab") {
      trapTab(event);
    }
  });
}
