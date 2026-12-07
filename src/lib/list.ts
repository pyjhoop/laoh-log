import type { PostMeta } from "@/lib/notion/mapper";

export const ALL_CATEGORY = "전체";

export type ListQuery = { category: string; q: string; page: number };

/** URL 쿼리 값에서 목록 상태를 만든다. 잘못된 값은 기본값으로 돌린다. */
export function parseListQuery(params: { get(name: string): string | null }): ListQuery {
  const page = Number.parseInt(params.get("page") ?? "1", 10);
  return {
    category: params.get("category") || ALL_CATEGORY,
    q: params.get("q") ?? "",
    page: Number.isFinite(page) && page >= 1 ? page : 1,
  };
}

/** 기본값은 쿼리에서 뺀다. 결과는 "?a=b" 또는 "". */
export function buildListQuery({ category, q, page }: ListQuery): string {
  const sp = new URLSearchParams();
  if (category !== ALL_CATEGORY) sp.set("category", category);
  if (q.trim()) sp.set("q", q);
  if (page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** 검색 대상은 title, summary, tags. */
export function filterList(posts: PostMeta[], category: string, q: string): PostMeta[] {
  const query = q.trim().toLowerCase();
  return posts.filter((p) => {
    if (category !== ALL_CATEGORY && p.category !== category) return false;
    if (!query) return true;
    return [p.title, p.summary, ...p.tags].join(" ").toLowerCase().includes(query);
  });
}

export function paginate<T>(items: T[], page: number, size: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), totalPages);
  return { items: items.slice((current - 1) * size, current * size), page: current, totalPages };
}
