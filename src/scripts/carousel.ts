// Carousel (spec §6.3): prev/next scroll one slide width, auto-rotation with
// wrap-around at both ends, and the track itself is focusable so arrow keys work.
// Behaviour is progressive — without JS the track is still a scrollable,
// keyboard-reachable container, so every slide stays reachable.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth';

document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((carousel) => {
  const track = carousel.querySelector<HTMLElement>('[data-carousel-track]');
  const prev = carousel.querySelector<HTMLButtonElement>('[data-carousel-prev]');
  const next = carousel.querySelector<HTMLButtonElement>('[data-carousel-next]');
  if (!track || !prev || !next) return;

  const slides = Array.from(track.querySelectorAll<HTMLElement>('[data-carousel-slide]'));
  if (slides.length === 0) return;

  let currentIndex = 0;
  let autoRotateInterval: number | null = null;
  const AUTO_ROTATE_DELAY = 5000; // 5 seconds between slides

  const step = (): number => {
    const slide = track.querySelector<HTMLElement>('[data-carousel-slide]');
    if (!slide) return track.clientWidth;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    return slide.getBoundingClientRect().width + gap;
  };

  const scrollToIndex = (index: number): void => {
    // Wrap around: if before first, go to last; if after last, go to first
    if (index < 0) {
      index = slides.length - 1;
    } else if (index >= slides.length) {
      index = 0;
    }

    currentIndex = index;
    const targetScroll = index * step();
    track.scrollTo({ left: targetScroll, behavior });
    
    // Update button states (never disable with wrap-around)
    prev.disabled = false;
    next.disabled = false;
  };

  const goToNext = (): void => {
    scrollToIndex(currentIndex + 1);
  };

  const goToPrev = (): void => {
    scrollToIndex(currentIndex - 1);
  };

  const startAutoRotation = (): void => {
    if (autoRotateInterval !== null) return; // Already running
    autoRotateInterval = window.setInterval(goToNext, AUTO_ROTATE_DELAY);
  };

  const stopAutoRotation = (): void => {
    if (autoRotateInterval !== null) {
      clearInterval(autoRotateInterval);
      autoRotateInterval = null;
    }
  };

  // Button handlers with wrap-around
  prev.addEventListener('click', () => {
    stopAutoRotation();
    goToPrev();
  });

  next.addEventListener('click', () => {
    stopAutoRotation();
    goToNext();
  });

  // Pause auto-rotation on hover/focus, resume on leave/blur
  carousel.addEventListener('mouseenter', stopAutoRotation);
  carousel.addEventListener('mouseleave', startAutoRotation);
  carousel.addEventListener('focusin', stopAutoRotation);
  carousel.addEventListener('focusout', startAutoRotation);

  // Keyboard navigation
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stopAutoRotation();
      goToPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stopAutoRotation();
      goToNext();
    }
  });

  // Track manual scrolling to update currentIndex
  track.addEventListener('scroll', () => {
    const scrollPos = track.scrollLeft;
    const slideWidth = step();
    const newIndex = Math.round(scrollPos / slideWidth);
    
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < slides.length) {
      currentIndex = newIndex;
    }
  }, { passive: true });

  // Initialize: start at first slide and begin auto-rotation
  scrollToIndex(0);
  startAutoRotation();
});
