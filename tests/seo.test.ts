import { describe, expect, it } from "vitest";
import { buildRss, escapeXml } from "@/lib/feed";
import type { PostMeta } from "@/lib/notion/mapper";
import { parseOrigin } from "@/lib/site";

const post = (n: number, over: Partial<PostMeta> = {}): PostMeta => ({
  id: `id-${n}`,
  slug: String(n),
  title: `글 ${n} & <b>`,
  date: "2026-01-02",
  category: "Spring",
  summary: "요약",
  tags: [],
  type: "Post",
  thumbnail: "/api/notion-image?page=x&prop=cover",
  lastEdited: "2026-01-03T00:00:00.000Z",
  ...over,
});

describe("parseOrigin", () => {
  it("유효한 http(s) URL은 origin만 돌려준다", () => {
    expect(parseOrigin("https://example.com/path")).toBe("https://example.com");
  });
  it("대괄호 자리표시자, 잘못된 값, 다른 프로토콜은 null", () => {
    expect(parseOrigin("https://[도메인]")).toBeNull();
    expect(parseOrigin("")).toBeNull();
    expect(parseOrigin(undefined)).toBeNull();
    expect(parseOrigin("not a url")).toBeNull();
    expect(parseOrigin("ftp://example.com")).toBeNull();
  });
});

describe("buildRss", () => {
  const xml = buildRss({
    siteUrl: "https://example.com",
    title: "T",
    description: "D",
    posts: [post(1), post(2, { type: "Page" })],
  });
  it("XML 특수문자를 이스케이프한다", () => {
    expect(escapeXml(`a&b<c>"d'`)).toBe("a&amp;b&lt;c&gt;&quot;d&apos;");
    expect(xml).toContain("글 1 &amp; &lt;b&gt;");
  });
  it("Post만 넣고 절대 링크를 쓴다", () => {
    expect(xml).toContain("<link>https://example.com/1</link>");
    expect(xml).not.toContain("https://example.com/2<");
    expect(xml).toContain("<pubDate>Fri, 02 Jan 2026 00:00:00 GMT</pubDate>");
  });
  it("썸네일/서명 URL을 노출하지 않는다", () => {
    expect(xml).not.toContain("notion-image");
    expect(xml).not.toContain("X-Amz-");
  });
  it("최대 20개", () => {
    const many = buildRss({
      siteUrl: "https://e.com",
      title: "T",
      description: "D",
      posts: Array.from({ length: 30 }, (_, i) => post(i + 1)),
    });
    expect(many.match(/<item>/g)).toHaveLength(20);
  });
});
