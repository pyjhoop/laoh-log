/**
 * 캐시 상수. Next.js Cache Components(`'use cache'`) 기준이다. (docs/DESIGN.md 1장 비고)
 *
 * `cacheLife`/`cacheTag`는 `'use cache'` 스코프 안에서 직접 호출해야 해서 여기서는 상수만 둔다.
 *
 *   async function getAllPosts() {
 *     'use cache'
 *     cacheLife(CACHE_PROFILE)
 *     cacheTag(CACHE_TAGS.posts)
 *     ...
 *   }
 */
export const CACHE_PROFILE = "blog";

export const CACHE_TAGS = {
  posts: "posts",
  post: (pageId: string) => `post:${pageId}`,
} as const;
