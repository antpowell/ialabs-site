// T5 — RSS 2.0 feed for the IAVISION blog (spec §9.1).
// Every non-draft post becomes one <item> (title, link, pubDate, description=
// excerpt), newest first. Route: /feed.xml — public/_redirects maps the old
// /feed/ URL here with a 301 (§12).

import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { sortPosts, postSlug } from "../data/posts";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\x27/g, "&apos;");
}

export const GET: APIRoute = async ({ site }) => {
  const posts = sortPosts(
    (await getCollection("posts")).filter((post) => !post.data.draft),
  );
  const base = site ?? new URL("https://ialabshtx.org/");
  const postUrl = (slug: string) => new URL(`/iavision/${slug}/`, base).href;

  const items = posts
    .map((post) => {
      const link = postUrl(postSlug(post.id));
      return [
        "    <item>",
        "      <title>" + escapeXml(post.data.title) + "</title>",
        "      <link>" + link + "</link>",
        "      <guid>" + link + "</guid>",
        "      <pubDate>" + post.data.date.toUTCString() + "</pubDate>",
        "      <description>" + escapeXml(post.data.excerpt) + "</description>",
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
    "<rss version=\"2.0\">",
    "  <channel>",
    "    <title>iA LABS — IAVISION</title>",
    "    <link>" + base.href + "</link>",
    "    <description>New posts from the iA LABS IAVISION knowledge portal.</description>",
    "    <language>en-US</language>",
    items,
    "  </channel>",
    "</rss>",
  ].join("\n");

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
