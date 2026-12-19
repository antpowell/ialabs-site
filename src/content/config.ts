// T5 - Content collection schemas for the IAVISION blog and the course stub.
// The posts schema mirrors the frontmatter shared by all eight extracted
// posts: title, slug, date, category, excerpt, author, hero (see DECISIONS.md).
// hero uses the image() helper Astro injects into function-form schemas
// (spec section 9.1). At build time it resolves the relative path against
// the post file, bundles the WebP through the asset pipeline, and pages
// receive full image metadata (src/width/height). A missing image file
// fails the build instead of rendering a broken img at runtime.
// Markdown body image references ride the same pipeline, so the migrated
// files stay in src/assets/img/posts/ (single deployed copy, 8 MB budget).
// draft is optional (no extracted post sets it); the feed and index filter
// on it, and getStaticPaths leaves drafts out of the build.
import { defineCollection, z } from "astro:content";

const posts = defineCollection({
  type: "content",
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      category: z.string(),
      excerpt: z.string(),
      author: z.string(),
      hero: image(),
      draft: z.boolean().optional().default(false),
    }),
});

// T8 (course pages) is out of scope for now; this schema only lets the
// existing stem-explorers markdown validate until then.
const courses = defineCollection({
  type: "content",
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      videoThumbnail: image().optional(),
    }),
});

export const collections = { posts, courses };
