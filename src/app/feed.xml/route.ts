import { cacheLife, cacheTag } from "next/cache";
import { CACHE_PROFILE, CACHE_TAGS } from "@/lib/cache";
import { buildRss } from "@/lib/feed";
import { getAllPosts } from "@/lib/notion/posts";
import { getSiteUrl } from "@/lib/site";
import { siteConfig } from "@/site.config";

async function getFeedXml(): Promise<string> {
  "use cache";
  cacheLife(CACHE_PROFILE);
  cacheTag(CACHE_TAGS.posts);
  const posts = (await getAllPosts()).filter((p) => p.type === "Post");
  posts.sort((a, b) => b.date.localeCompare(a.date));
  return buildRss({
    siteUrl: getSiteUrl(),
    title: siteConfig.title,
    description: siteConfig.description,
    posts,
  });
}

export async function GET() {
  return new Response(await getFeedXml(), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
