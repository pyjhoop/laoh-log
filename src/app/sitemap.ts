import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { CACHE_PROFILE, CACHE_TAGS } from "@/lib/cache";
import { getAllPosts } from "@/lib/notion/posts";
import { absoluteUrl } from "@/lib/site";

function toDate(iso: string): Date | undefined {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife(CACHE_PROFILE);
  cacheTag(CACHE_TAGS.posts);

  const posts = await getAllPosts();
  const latest = posts
    .map((p) => p.lastEdited)
    .sort()
    .at(-1);

  return [
    { url: absoluteUrl("/"), lastModified: latest ? toDate(latest) : undefined },
    ...posts.map((p) => ({
      url: absoluteUrl(`/${p.slug}`),
      lastModified: toDate(p.lastEdited),
    })),
  ];
}
