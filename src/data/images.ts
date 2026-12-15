// Pre-generated image variants (built at T2, §13.2) surfaced as plain <img>
// srcset data for gallery / carousel / hero imagery.
//
// Why not astro:assets' <Image />: §4's path note prefers it, but §8.5 pins the
// exact markup (an `img` with `loading="lazy"`, `decoding="async"` and a
// 400/800/1200w WebP srcset) and §13.2 sets a hard 8 MB total-WebP budget that
// §16 enforces. T2 already produced those exact variants; re-encoding them
// through <Image /> would regenerate the set and put the budget at risk. So we
// emit the variants we already ship and build the srcset by hand.
// Recorded in DECISIONS.md (2026-12-15).
import { gallery, type GalleryEntry } from './load';

interface Variant {
  src: string;
  width: number;
  height: number;
}

const galleryVariants = import.meta.glob<Variant>('../assets/gallery/*.webp', {
  eager: true,
  import: 'default',
});
const carouselVariants = import.meta.glob<Variant>('../assets/carousel/*.webp', {
  eager: true,
  import: 'default',
});

const WIDTHS = [400, 800, 1200] as const;

export interface ImageSet {
  src: string;
  srcset: string;
  width: number;
  height: number;
}

/** Resolve a `gallery.yaml` entry (`file` + `dir`) to an `img`-ready image set. */
export function imageSet(file: string, dir: string = 'gallery'): ImageSet {
  const base = dir === 'carousel' ? '../assets/carousel' : '../assets/gallery';
  const pool = dir === 'carousel' ? carouselVariants : galleryVariants;

  const parts: string[] = [];
  let largest: Variant | undefined;

  for (const width of WIDTHS) {
    const variant = pool[`${base}/${file}-${width}w.webp`];
    if (!variant) continue;
    parts.push(`${variant.src} ${width}w`);
    if (!largest || width === 1200) largest = variant;
  }

  if (!largest) {
    throw new Error(
      `imageSet: no WebP variants for "${file}" in ${base} — check src/data/gallery.yaml`,
    );
  }

  return {
    src: largest.src,
    srcset: parts.join(', '),
    width: largest.width,
    height: largest.height,
  };
}

/** Same as `imageSet`, plus the alt text recorded for that gallery image. */
export function galleryImage(file: string): ImageSet & { alt: string } {
  const entry: GalleryEntry | undefined = gallery.images[file];
  return {
    ...imageSet(file, 'gallery'),
    alt: entry?.alt || `${file} — IA LABS STEAM program photo`,
  };
}
