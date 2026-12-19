// T5 - Shared helpers for the IAVISION blog collection (spec sections 8.3 / 9.1).
// Used by src/pages/iavision/index.astro, src/pages/iavision/[slug].astro and
// src/pages/feed.xml.ts so the blog index, post pages and RSS all agree on
// sort order and date format.
import type { CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"posts">;

// Newest first (spec 8.3 item 4). Ties break on slug so the order stays
// stable across machines and rebuilds.
export function sortPosts(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => {
    const diff = b.data.date.getTime() - a.data.date.getTime();
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
}

// "March 28, 2025" format (spec 8.3 item 4). Pinned to UTC so rendered
// dates never shift with the build machine timezone.
export function formatPostDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function postSlug(id: string): string {
  return id.endsWith(".md") ? id.slice(0, -3) : id;
}
