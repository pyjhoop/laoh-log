import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  blockIdFromSource,
  demoteH1,
  extractToc,
  normalizeNotionTags,
  proxyUploadedImages,
  replaceImageUrls,
} from "@/lib/notion/markdown";

const fixture = JSON.parse(readFileSync("tests/fixtures/sample-markdown.json", "utf8")) as {
  markdown: string;
  truncated: boolean;
  unknown_block_ids: string[];
};

describe("demoteH1", () => {
  it("h1을 h2로 낮추되 코드 블록 안은 건드리지 않는다", () => {
    const md = "# 제목\n\n```py\n# 주석\n```\n\n## 이미 h2\n";
    expect(demoteH1(md)).toBe("## 제목\n\n```py\n# 주석\n```\n\n## 이미 h2\n");
  });
});

describe("extractToc", () => {
  it("h2, h3만 뽑고 한글 id와 중복 id를 만든다", () => {
    const toc = extractToc("## 개요\n\n### 세부 항목\n\n## 개요\n\n#### 제외\n");
    expect(toc).toEqual([
      { id: "개요", text: "개요", depth: 2 },
      { id: "세부-항목", text: "세부 항목", depth: 3 },
      { id: "개요-1", text: "개요", depth: 2 },
    ]);
  });
  it("코드 안의 # 줄과 인라인 마크업을 무시한다", () => {
    const toc = extractToc("```\n## no\n```\n\n## `code` **굵게**\n");
    expect(toc).toEqual([{ id: "code-굵게", text: "code 굵게", depth: 2 }]);
  });
});

describe("replaceImageUrls", () => {
  it("resolve가 돌려준 URL로 바꾸고 null이면 그대로 둔다", () => {
    const md = "![a](https://s3/a.png?sig=1) ![b](https://ext/b.png)";
    const out = replaceImageUrls(md, (u) =>
      u.includes("s3") ? "/api/notion-image?block=x" : null,
    );
    expect(out).toBe("![a](/api/notion-image?block=x) ![b](https://ext/b.png)");
  });
});

describe("실제 retrieveMarkdown fixture", () => {
  it("잘리지 않았고 확장 태그가 들어 있다", () => {
    expect(fixture.truncated).toBe(false);
    for (const tag of ["<callout", "<toggle>", "<columns>", "<bookmark"]) {
      expect(fixture.markdown).toContain(tag);
    }
  });
  it("h1을 낮추고 목차를 만든다", () => {
    const md = demoteH1(fixture.markdown);
    expect(md).not.toMatch(/^# /m);
    const toc = extractToc(md);
    expect(toc.map((t) => t.text)).toContain("본문 h1 (h2로 낮춰져야 한다)");
    expect(toc.find((t) => t.text === "세부 항목 h3")?.depth).toBe(3);
  });
});

describe("업로드 이미지 프록시 (방식 A)", () => {
  it("fixture의 <image>에서 block id를 꺼낸다", () => {
    const src = /<image source="([^"]+)"/.exec(fixture.markdown)![1];
    expect(blockIdFromSource(src)).toBe("42f46392-b903-8092-a43f-fca871847aba");
  });
  it("업로드 이미지는 프록시 URL로 바꾸고 서명 URL을 남기지 않는다", () => {
    const out = proxyUploadedImages(fixture.markdown);
    expect(out).toContain("![](/api/notion-image?block=42f46392-b903-8092-a43f-fca871847aba)");
    expect(out).not.toContain("X-Amz-");
    expect(out).not.toContain("<image");
  });
  it("external 이미지와 block id 없는 태그는 그대로 둔다", () => {
    const md = '![a](https://ext/a.png)\n<image source="https://x/y.png" />';
    expect(proxyUploadedImages(md)).toBe(md);
  });
});

describe("normalizeNotionTags", () => {
  it("자기닫힘 확장 태그를 명시적으로 닫는다", () => {
    expect(normalizeNotionTags('<bookmark source="https://a.dev" />')).toBe(
      '<bookmark source="https://a.dev"></bookmark>',
    );
  });
  it("<p />는 지우고 br/hr은 둔다", () => {
    expect(normalizeNotionTags("<p />")).toBe("");
    expect(normalizeNotionTags("a<br />b")).toBe("a<br />b");
  });
  it("프록시되지 않은 image는 마크다운 이미지로 바꾼다", () => {
    expect(normalizeNotionTags('<image source="https://x.dev/a.png" />')).toBe(
      "![](https://x.dev/a.png)",
    );
  });
  it("코드 펜스 안은 건드리지 않는다", () => {
    const md = '```html\n<bookmark source="x" />\n```';
    expect(normalizeNotionTags(md)).toBe(md);
  });
});

describe("normalizeNotionTags 닫는 태그", () => {
  it("문단에 붙은 닫는 블록 태그 앞에 빈 줄을 넣는다", () => {
    expect(normalizeNotionTags("<toggle>\n제목\n\n내용\n</toggle>")).toBe(
      "<toggle>\n제목\n\n내용\n\n</toggle>",
    );
  });
  it("이미 빈 줄이 있으면 그대로 둔다", () => {
    const md = "<toggle>\n제목\n\n내용\n\n</toggle>";
    expect(normalizeNotionTags(md)).toBe(md);
  });
});
