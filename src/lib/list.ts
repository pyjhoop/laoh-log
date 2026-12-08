import type { PostMeta } from "@/lib/notion/mapper";

export const ALL_CATEGORY = "전체";

/** date는 캘린더에서 고른 날짜(`yyyy-mm-dd`). 없으면 "". */
export type ListQuery = { category: string; q: string; date: string; page: number };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** URL 쿼리 값에서 목록 상태를 만든다. 잘못된 값은 기본값으로 돌린다. */
export function parseListQuery(params: { get(name: string): string | null }): ListQuery {
  const page = Number.parseInt(params.get("page") ?? "1", 10);
  const date = params.get("date") ?? "";
  return {
    category: params.get("category") || ALL_CATEGORY,
    q: params.get("q") ?? "",
    date: DATE_RE.test(date) ? date : "",
    page: Number.isFinite(page) && page >= 1 ? page : 1,
  };
}

/** 기본값은 쿼리에서 뺀다. 결과는 "?a=b" 또는 "". */
export function buildListQuery({ category, q, date, page }: ListQuery): string {
  const sp = new URLSearchParams();
  if (category !== ALL_CATEGORY) sp.set("category", category);
  if (date) sp.set("date", date);
  if (q.trim()) sp.set("q", q);
  if (page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** 카테고리, 날짜로 거르고 title, summary, tags에서 검색한다. */
export function filterList(
  posts: PostMeta[],
  { category, q, date }: Pick<ListQuery, "category" | "q" | "date">,
): PostMeta[] {
  const query = q.trim().toLowerCase();
  return posts.filter((p) => {
    if (category !== ALL_CATEGORY && p.category !== category) return false;
    if (date && p.date.slice(0, 10) !== date) return false;
    if (!query) return true;
    return [p.title, p.summary, ...p.tags].join(" ").toLowerCase().includes(query);
  });
}

/** 날짜별 글 개수(캘린더 표시용). */
export function countByDate(posts: PostMeta[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const p of posts) {
    const key = p.date.slice(0, 10);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export function paginate<T>(items: T[], page: number, size: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), totalPages);
  return { items: items.slice((current - 1) * size, current * size), page: current, totalPages };
}
