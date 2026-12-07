import type { PostMeta } from "@/lib/notion/mapper";

export const FEED_LIMIT = 20;

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function rfc822(isoDate: string): string | null {
  const d = new Date(isoDate);
  return Number.isNaN(d.getTime()) ? null : d.toUTCString();
}

/** RSS 2.0. 최근 FEED_LIMIT개의 Post. 이미지 URL은 넣지 않는다(만료되는 Notion URL 방지). */
export function buildRss(args: {
  siteUrl: string;
  title: string;
  description: string;
  posts: PostMeta[];
}): string {
  const { siteUrl, title, description } = args;
  const posts = args.posts.filter((p) => p.type === "Post").slice(0, FEED_LIMIT);
  const items = posts.map((p) => {
    const link = `${siteUrl}/${p.slug}`;
    const pub = rfc822(p.date);
    return [
      "    <item>",
      `      <title>${escapeXml(p.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      pub ? `      <pubDate>${pub}</pubDate>` : null,
      p.category ? `      <category>${escapeXml(p.category)}</category>` : null,
      p.summary ? `      <description>${escapeXml(p.summary)}</description>` : null,
      "    </item>",
    ]
      .filter(Boolean)
      .join("\n");
  });
  const built = posts[0] ? rfc822(posts[0].date) : null;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(title)}</title>`,
    `    <link>${escapeXml(siteUrl)}</link>`,
    `    <description>${escapeXml(description)}</description>`,
    "    <language>ko</language>",
    built ? `    <lastBuildDate>${built}</lastBuildDate>` : null,
    `    <atom:link href="${escapeXml(siteUrl)}/feed.xml" rel="self" type="application/rss+xml"/>`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ]
    .filter((l) => l !== null)
    .join("\n");
}
