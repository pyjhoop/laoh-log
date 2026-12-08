import { describe, expect, it } from "vitest";
import {
  buildListQuery,
  countByDate,
  filterList,
  paginate,
  parseListQuery,
} from "@/lib/list";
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

const all = { category: "전체", q: "", date: "" };

describe("list", () => {
  it("쿼리를 읽고 잘못된 page와 date는 기본값으로 돌린다", () => {
    const p = (s: string) => parseListQuery(new URLSearchParams(s));
    expect(p("")).toEqual({ category: "전체", q: "", date: "", page: 1 });
    expect(p("category=Spring&q=redis&date=2026-12-02&page=2")).toEqual({
      category: "Spring",
      q: "redis",
      date: "2026-12-02",
      page: 2,
    });
    expect(p("page=abc").page).toBe(1);
    expect(p("page=-3").page).toBe(1);
    expect(p("date=2026.12.02").date).toBe("");
  });

  it("기본값은 쿼리에서 뺀다", () => {
    expect(buildListQuery({ ...all, page: 1 })).toBe("");
    expect(buildListQuery({ category: "Spring", q: "redis", date: "2026-12-02", page: 2 })).toBe(
      "?category=Spring&date=2026-12-02&q=redis&page=2",
    );
  });

  it("title, summary, tags에서 검색하고 카테고리와 날짜로 거른다", () => {
    const posts = [
      post(1, { title: "Redis 캐시" }),
      post(2, { summary: "redis 설명", category: "DB", date: "2026-12-02" }),
      post(3, { tags: ["REDIS"] }),
      post(4),
    ];
    const slugs = (q: Partial<typeof all>) => filterList(posts, { ...all, ...q }).map((p) => p.slug);
    expect(slugs({ q: "redis" })).toEqual(["1", "2", "3"]);
    expect(slugs({ category: "DB", q: "redis" })).toEqual(["2"]);
    expect(slugs({ q: "  " })).toHaveLength(4);
    expect(slugs({ date: "2026-12-02" })).toEqual(["2"]);
    expect(slugs({ date: "2026-12-01", q: "redis" })).toEqual(["1", "3"]);
  });

  it("날짜별 글 개수를 센다", () => {
    const counts = countByDate([post(1), post(2), post(3, { date: "2026-11-30" })]);
    expect(counts.get("2026-12-01")).toBe(2);
    expect(counts.get("2026-11-30")).toBe(1);
    expect(counts.get("2026-12-02")).toBeUndefined();
  });

  it("범위를 벗어난 page는 보정한다", () => {
    const items = Array.from({ length: 13 }, (_, i) => i);
    expect(paginate(items, 3, 6)).toMatchObject({ page: 3, totalPages: 3, items: [12] });
    expect(paginate(items, 99, 6).page).toBe(3);
    expect(paginate([], 1, 6)).toMatchObject({ page: 1, totalPages: 1, items: [] });
  });
});
