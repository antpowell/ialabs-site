// Build-time loader for the src/data/*.yaml files.
//
// The spec pins exactly four runtime dependencies (§2/§4: "no additional
// top-level dependencies"), so instead of adding a YAML package we ship a
// minimal parser that supports exactly what our data files use:
//   - flat `key: value` pairs
//   - nested maps of any depth (`parent:` followed by indented `key: value`)
//   - single/double-quoted values and trailing `#` comments
// If a future data file needs lists or other YAML features, extend the
// parser here (and note it in DECISIONS.md) rather than editing call sites.
import siteRaw from './site.yaml?raw';
import statsRaw from './stats.yaml?raw';
import testimonialsRaw from './testimonials.yaml?raw';
import galleryRaw from './gallery.yaml?raw';

export type YamlMap = Record<string, string>;
export type YamlValue = string | { [key: string]: YamlValue };
export type YamlDoc = Record<string, YamlValue>;

function unquote(value: string): string {
  const v = value.trim();
  if (v.startsWith('"')) {
    const end = v.indexOf('"', 1);
    if (end > 0) return v.slice(1, end);
  }
  if (v.startsWith("'")) {
    const end = v.indexOf("'", 1);
    if (end > 0) return v.slice(1, end);
  }
  const comment = v.indexOf(' #');
  return (comment >= 0 ? v.slice(0, comment) : v).trim();
}

export function parseSimpleYaml(raw: string): YamlDoc {
  const out: YamlDoc = {};
  // stack of [indent, map] pairs; stack[0] is the document root
  const stack: Array<[number, Record<string, YamlValue>]> = [[-1, out]];
  // Split on CRLF as well as LF: `.` never matches `\r`, so a file saved with
  // Windows line endings silently dropped every `key: value` line (the key lines
  // survived because `\s*` in the regex swallowed the `\r`). gallery.yaml is the
  // first CRLF data file we consume — see DECISIONS.md.
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const m = line.match(/^(\s*)([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!m) continue;
    const indent = m[1].length;
    const key = m[2];
    const rest = m[3];
    while (stack.length > 1 && indent <= stack[stack.length - 1][0]) stack.pop();
    const parent = stack[stack.length - 1][1];
    if (rest.trim() === '') {
      const child: Record<string, YamlValue> = {};
      parent[key] = child;
      stack.push([indent, child]);
    } else {
      parent[key] = unquote(rest);
    }
  }
  return out;
}

export interface SiteData {
  org: string;
  tagline_logo_note: string;
  address: string;
  email: string;
  phone: string;
  ein: string;
  socials: YamlMap;
  external: YamlMap;
}

export interface Testimonial {
  name: string;
  rating: string;
  text: string;
}

export interface Stat {
  value: string;
  label: string;
}

/** One entry of `gallery.yaml` — `dir` says which assets folder holds the variants. */
export interface GalleryEntry {
  file: string;
  alt: string;
  dir?: string;
}

export interface GalleryDoc {
  images: Record<string, GalleryEntry>;
  carousel: Record<string, GalleryEntry>;
}

export const site = parseSimpleYaml(siteRaw) as unknown as SiteData;
export const stats = parseSimpleYaml(statsRaw) as unknown as Record<string, Stat>;

// Display order for the impact numbers (§8.1 item 2 and §8.2 item 5). Ordering
// lives here rather than in the YAML because the minimal parser has no list
// syntax — extend the parser if that changes (see DECISIONS.md).
export const statList: Stat[] = [
  stats.lives_impacted,
  stats.active_steam_programs,
  stats.veteran_led_mentorship,
];

export const testimonials = parseSimpleYaml(
  testimonialsRaw,
) as unknown as Record<string, Testimonial>;

export const gallery = parseSimpleYaml(galleryRaw) as unknown as GalleryDoc;

// §8.1 item 7 — "MEET US IN THE FIELD" is the live homepage Jetpack slideshow:
// 16 slides in the exact live order (recorded at T2, see DECISIONS.md).
export const carouselSlides: GalleryEntry[] = Object.keys(gallery.carousel)
  .sort()
  .map((key) => gallery.carousel[key]);

// §10.2 — registration-form event options. Events dated today or later are
// offered; when none remain the form shows the spec empty state and still
// accepts submissions. events.yaml is edited by the owner (Q1), not the markup.
import eventsRaw from "./events.yaml?raw";

export interface EventEntry {
  id: string;
  name: string;
  date: string;
}

export function upcomingEvents(now: Date = new Date()): EventEntry[] {
  const doc = parseSimpleYaml(eventsRaw) as unknown as {
    events?: Record<string, { name?: string; date?: string }>;
  };
  const today = now.toISOString().slice(0, 10);
  return Object.keys(doc.events ?? {})
    .sort()
    .map((id) => {
      const entry = doc.events![id];
      return { id, name: String(entry.name ?? ""), date: String(entry.date ?? "") };
    })
    .filter((entry) => entry.name !== "" && entry.date >= today);
}
