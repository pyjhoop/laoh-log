import { cacheLife, cacheTag } from "next/cache";
import { CACHE_PROFILE, CACHE_TAGS } from "@/lib/cache";
import type { PostMeta } from "./mapper";
import { demoteH1, extractToc, proxyUploadedImages, type TocItem } from "./markdown";
import { notionCall } from "./client";
import { adjacentOf, countCategories, fetchAllPosts, filterPosts, relatedOf } from "./source";

/** Public 글 전체(Post와 Page). 내부용. */
export async function getAllPosts(): Promise<PostMeta[]> {
  "use cache";
  cacheLife(CACHE_PROFILE);
  cacheTag(CACHE_TAGS.posts);
  return fetchAllPosts();
}

/** type=Post만, 날짜 내림차순. */
export async function getPosts(): Promise<PostMeta[]> {
  return filterPosts(await getAllPosts());
}

/** "전체" 포함. */
export async function getCategories(): Promise<{ name: string; count: number }[]> {
  return countCategories(await getPosts());
}

export type PostDetail = PostMeta & {
  markdown: string;
  toc: TocItem[];
};

async function fetchMarkdown(pageId: string): Promise<string> {
  const parts: string[] = [];
  let res = await notionCall((n) => n.pages.retrieveMarkdown({ page_id: pageId }));
  parts.push(res.markdown);
  // truncated이면 unknown_block_ids를 page_id 자리에 넣어 이어서 받는다.
  const queue = res.truncated ? [...res.unknown_block_ids] : [];
  while (queue.length) {
    const next = queue.shift()!;
    res = await notionCall((n) => n.pages.retrieveMarkdown({ page_id: next }));
    parts.push(res.markdown);
    if (res.truncated) queue.push(...res.unknown_block_ids);
  }
  return parts.join("\n\n");
}

async function getPostDetail(pageId: string): Promise<{ markdown: string; toc: TocItem[] }> {
  "use cache";
  cacheLife(CACHE_PROFILE);
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.post(pageId));
  const markdown = proxyUploadedImages(demoteH1(await fetchMarkdown(pageId)));
  return { markdown, toc: extractToc(markdown) };
}

/** slug(ID 번호)로 글을 찾는다. 숫자가 아니거나, 없거나, 비공개면 null. */
export async function getPostBySlug(slug: string): Promise<PostDetail | null> {
  if (!/^\d+$/.test(slug)) return null;
  const meta = (await getAllPosts()).find((p) => p.slug === slug);
  if (!meta) return null;
  return { ...meta, ...(await getPostDetail(meta.id)) };
}

/** 이전 글(더 오래된 글)과 다음 글(더 최근 글). type=Post 사이에서만 찾는다. */
export async function getAdjacentPosts(id: string) {
  return adjacentOf(await getPosts(), id);
}

/** 같은 카테고리의 최신 글 n개(현재 글 제외). */
export async function getRelatedPosts(id: string, n = 3) {
  return relatedOf(await getPosts(), id, n);
}
