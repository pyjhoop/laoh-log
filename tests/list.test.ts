import { describe, expect, it } from "vitest";
import { buildListQuery, filterList, paginate, parseListQuery } from "@/lib/list";
import type { PostMeta } from "@/lib/notion/mapper";

const post = (n: number, over: Partial<PostMeta> = {}): PostMeta => ({
  id: `id${n}`,
  slug: String(n),
  title: `글 ${n}`,
  date: "2026-12-01",
  category: "Spring",
  summary: "",
  tags: [],
  type: "Post",
  thumbnail: null,
  lastEdited: "",
  ...over,
});

describe("list", () => {
  it("쿼리를 읽고 잘못된 page는 1로 돌린다", () => {
    const p = (s: string) => parseListQuery(new URLSearchParams(s));
    expect(p("")).toEqual({ category: "전체", q: "", page: 1 });
    expect(p("category=Spring&q=redis&page=2")).toEqual({
      category: "Spring",
      q: "redis",
      page: 2,
    });
    expect(p("page=abc").page).toBe(1);
    expect(p("page=-3").page).toBe(1);
  });

  it("기본값은 쿼리에서 뺀다", () => {
    expect(buildListQuery({ category: "전체", q: "", page: 1 })).toBe("");
    expect(buildListQuery({ category: "Spring", q: "redis", page: 2 })).toBe(
      "?category=Spring&q=redis&page=2",
    );
  });

  it("title, summary, tags에서 검색하고 카테고리로 거른다", () => {
    const posts = [
      post(1, { title: "Redis 캐시" }),
      post(2, { summary: "redis 설명", category: "DB" }),
      post(3, { tags: ["REDIS"] }),
      post(4),
    ];
    expect(filterList(posts, "전체", "redis").map((p) => p.slug)).toEqual(["1", "2", "3"]);
    expect(filterList(posts, "DB", "redis").map((p) => p.slug)).toEqual(["2"]);
    expect(filterList(posts, "전체", "  ")).toHaveLength(4);
  });

  it("범위를 벗어난 page는 보정한다", () => {
    const items = Array.from({ length: 13 }, (_, i) => i);
    expect(paginate(items, 3, 6)).toMatchObject({ page: 3, totalPages: 3, items: [12] });
    expect(paginate(items, 99, 6).page).toBe(3);
    expect(paginate([], 1, 6)).toMatchObject({ page: 1, totalPages: 1, items: [] });
  });
});
