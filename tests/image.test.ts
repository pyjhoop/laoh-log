import { describe, expect, it } from "vitest";
import { fileUrl, normalizeUuid } from "@/lib/notion/image";

describe("normalizeUuid", () => {
  it("하이픈 유무와 대소문자를 통일한다", () => {
    const dashed = "1a2b3c4d-1111-2222-3333-444455556666";
    expect(normalizeUuid(dashed.replace(/-/g, "").toUpperCase())).toBe(dashed);
    expect(normalizeUuid(dashed)).toBe(dashed);
  });

  it("UUID가 아니면 null", () => {
    expect(normalizeUuid(null)).toBeNull();
    expect(normalizeUuid("../etc/passwd")).toBeNull();
    expect(normalizeUuid("1234")).toBeNull();
  });
});

describe("fileUrl", () => {
  it("external과 file의 URL을 꺼낸다", () => {
    expect(fileUrl({ type: "external", external: { url: "https://a.com/x.png" } })).toBe(
      "https://a.com/x.png",
    );
    expect(fileUrl({ type: "file", file: { url: "https://s3.com/y.png?X-Amz-Signature=1" } })).toBe(
      "https://s3.com/y.png?X-Amz-Signature=1",
    );
  });

  it("http(s)가 아니거나 비어 있으면 null", () => {
    expect(fileUrl({ type: "external", external: { url: "javascript:alert(1)" } })).toBeNull();
    expect(fileUrl(null)).toBeNull();
    expect(fileUrl({})).toBeNull();
  });
});
