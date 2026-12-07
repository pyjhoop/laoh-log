import { describe, expect, it } from "vitest";
import { CACHE_PROFILE, CACHE_TAGS } from "@/lib/cache";

describe("cache 상수", () => {
  it("글 상세 태그는 page id 기준이다", () => {
    expect(CACHE_TAGS.post("abc")).toBe("post:abc");
    expect(CACHE_TAGS.posts).toBe("posts");
  });

  it("캐시 프로필 이름이 정해져 있다", () => {
    expect(CACHE_PROFILE).toBe("blog");
  });
});
