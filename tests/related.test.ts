import { describe, expect, it } from "vitest";
import type { PostMeta } from "@/lib/notion/mapper";
import { adjacentOf, relatedOf } from "@/lib/notion/source";

const post = (n: number, category = "Spring"): PostMeta => ({
  id: `id${n}`,
  slug: String(n),
  title: `글 ${n}`,
  date: "2026-12-01",
  category,
  summary: "",
  tags: [],
  type: "Post",
  thumbnail: null,
  lastEdited: "",
});

// 날짜 내림차순: 5(최신) ... 1(가장 오래됨)
const posts = [post(5), post(4, "DB"), post(3), post(2), post(1)];

describe("adjacentOf", () => {
  it("이전 글은 더 오래된 글, 다음 글은 더 최근 글", () => {
    const { prev, next } = adjacentOf(posts, "id3");
    expect(prev?.id).toBe("id2");
    expect(next?.id).toBe("id4");
  });
  it("양 끝은 null", () => {
    expect(adjacentOf(posts, "id5").next).toBeNull();
    expect(adjacentOf(posts, "id1").prev).toBeNull();
  });
  it("목록에 없으면 둘 다 null", () => {
    expect(adjacentOf(posts, "nope")).toEqual({ prev: null, next: null });
  });
});

describe("relatedOf", () => {
  it("같은 카테고리의 최신 글, 자기 자신 제외, 최대 n개", () => {
    expect(relatedOf(posts, "id5").map((p) => p.id)).toEqual(["id3", "id2", "id1"]);
    expect(relatedOf(posts, "id5", 2).map((p) => p.id)).toEqual(["id3", "id2"]);
  });
  it("목록에 없으면 빈 배열", () => {
    expect(relatedOf(posts, "nope")).toEqual([]);
  });
});
