import { describe, expect, it } from "vitest";
import { readingMinutes } from "@/lib/reading";

describe("readingMinutes", () => {
  it("짧은 글도 최소 1분", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("## 제목\n\n짧은 글")).toBe(1);
  });

  it("공백 제외 500자당 1분으로 계산한다", () => {
    expect(readingMinutes("가".repeat(1500))).toBe(3);
    expect(readingMinutes("가 나 ".repeat(500))).toBe(2);
  });

  it("이미지, 링크 주소, 태그, 코드 펜스는 세지 않는다", () => {
    const noise = `![alt](https://example.com/${"x".repeat(2000)}.png)\n<callout icon="i">\n\`\`\`java\n\`\`\``;
    expect(readingMinutes(noise)).toBe(1);
    expect(readingMinutes(`[${"가".repeat(1000)}](https://${"x".repeat(5000)})`)).toBe(2);
  });
});
