import { describe, expect, it } from "vitest";
import { mapPage, mapSlug, type NotionPageLike } from "@/lib/notion/mapper";
import { countCategories, filterPosts } from "@/lib/notion/source";

const page = (
  over: Partial<NotionPageLike> & { props?: Record<string, unknown> } = {},
): NotionPageLike => ({
  id: "11111111-1111-1111-1111-111111111111",
  last_edited_time: "2026-12-01T00:00:00.000Z",
  cover: null,
  properties: {
    title: { type: "title", title: [{ plain_text: "안녕" }, { plain_text: " 세상" }] },
    id: { type: "unique_id", unique_id: { prefix: null, number: 12 } },
    date: { type: "date", date: { start: "2026-11-30T09:00:00.000+09:00" } },
    category: { type: "select", select: { name: "Spring" } },
    summary: { type: "rich_text", rich_text: [{ plain_text: "요약" }] },
    tags: { type: "multi_select", multi_select: [{ name: "a" }, { name: "b" }] },
    type: { type: "select", select: { name: "Post" } },
    thumbnail: { type: "files", files: [] },
    ...over.props,
  },
  ...over,
});

describe("mapSlug", () => {
  it("unique_id.number를 slug로 쓴다", () => {
    expect(mapSlug(page())).toBe("12");
  });
  it("prefix가 있어도 숫자만 쓴다", () => {
    const p = page({
      props: { id: { type: "unique_id", unique_id: { prefix: "POST-", number: 7 } } },
    });
    expect(mapSlug(p)).toBe("7");
  });
  it("id 속성이 없으면 null이고 글은 건너뛴다", () => {
    const p = page({ props: { id: undefined } });
    expect(mapSlug(p)).toBeNull();
    expect(mapPage(p)).toBeNull();
  });
});

describe("mapPage", () => {
  it("속성을 PostMeta로 바꾼다", () => {
    expect(mapPage(page())).toMatchObject({
      slug: "12",
      title: "안녕 세상",
      date: "2026-11-30",
      category: "Spring",
      summary: "요약",
      tags: ["a", "b"],
      type: "Post",
      thumbnail: null,
    });
  });
  it("속성이 비면 기본값을 쓴다", () => {
    const p = page({
      props: { title: undefined, summary: undefined, category: undefined, tags: undefined },
    });
    expect(mapPage(p)).toMatchObject({ title: "제목 없음", summary: "", category: "", tags: [] });
  });
  it("썸네일: external은 그대로, 업로드 파일은 프록시, 없으면 cover", () => {
    const ext = page({
      props: {
        thumbnail: {
          type: "files",
          files: [{ type: "external", external: { url: "https://x/y.png" } }],
        },
      },
    });
    expect(mapPage(ext)?.thumbnail).toBe("https://x/y.png");

    const file = page({
      props: {
        thumbnail: {
          type: "files",
          files: [{ type: "file", file: { url: "https://s3/x?X-Amz-Signature=1" } }],
        },
      },
    });
    expect(mapPage(file)?.thumbnail).toBe(
      "/api/notion-image?page=11111111-1111-1111-1111-111111111111&prop=thumbnail",
    );

    const cover = page({
      cover: { type: "file", file: { url: "https://s3/c?X-Amz-Signature=1" } },
    });
    expect(mapPage(cover)?.thumbnail).toBe(
      "/api/notion-image?page=11111111-1111-1111-1111-111111111111&prop=cover",
    );

    const extCover = page({ cover: { type: "external", external: { url: "https://x/c.png" } } });
    expect(mapPage(extCover)?.thumbnail).toBe("https://x/c.png");
  });
});

describe("목록 가공", () => {
  const a = { ...mapPage(page())!, date: "2026-01-01" };
  const b = { ...a, slug: "13", date: "2026-02-01", category: "Infra" };
  const about = { ...a, slug: "14", type: "Page" as const };

  it("Post만 남기고 날짜 내림차순", () => {
    expect(filterPosts([a, about, b]).map((p) => p.slug)).toEqual(["13", "12"]);
  });
  it("카테고리 개수, 전체 포함", () => {
    expect(countCategories([a, b])).toEqual([
      { name: "전체", count: 2 },
      { name: "Spring", count: 1 },
      { name: "Infra", count: 1 },
    ]);
  });
});
