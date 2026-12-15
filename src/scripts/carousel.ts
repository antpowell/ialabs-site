// Carousel (spec §6.3): prev/next scroll one slide width, buttons disable at the
// ends, and the track itself is focusable so arrow keys work. Behaviour is
// progressive — without JS the track is still a scrollable, keyboard-reachable
// container, so every slide stays reachable.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth';

document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((carousel) => {
  const track = carousel.querySelector<HTMLElement>('[data-carousel-track]');
  const prev = carousel.querySelector<HTMLButtonElement>('[data-carousel-prev]');
  const next = carousel.querySelector<HTMLButtonElement>('[data-carousel-next]');
  if (!track || !prev || !next) return;

  const step = (): number => {
    const slide = track.querySelector<HTMLElement>('[data-carousel-slide]');
    if (!slide) return track.clientWidth;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    return slide.getBoundingClientRect().width + gap;
  };

  const syncControls = (): void => {
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
  };

  prev.addEventListener('click', () => {
    track.scrollBy({ left: -step(), behavior });
  });

  next.addEventListener('click', () => {
    track.scrollBy({ left: step(), behavior });
  });

  track.addEventListener('scroll', syncControls, { passive: true });
  window.addEventListener('resize', syncControls);

  syncControls();
});
