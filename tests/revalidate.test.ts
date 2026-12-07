import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag }));

const { POST: revalidatePost } = await import("@/app/api/revalidate/route");
const { POST: webhookPost } = await import("@/app/api/webhooks/notion/route");
const { signNotionBody, tagsForEvent } = await import("@/lib/revalidate");

const SECRET = "test-secret";
const DS = "263104cd-477e-804b-8c32-000b2fcd241a";
const PAGE = "11111111-2222-3333-4444-555555555555";

const req = (body: string | undefined, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/x", { method: "POST", body, headers });

beforeEach(() => {
  revalidateTag.mockClear();
  vi.stubEnv("REVALIDATE_SECRET", SECRET);
  vi.stubEnv("NOTION_WEBHOOK_SECRET", "verif_token");
  vi.stubEnv("NOTION_DATA_SOURCE_ID", DS);
});

describe("/api/revalidate", () => {
  const auth = { authorization: `Bearer ${SECRET}` };

  it("토큰이 없거나 틀리면 401", async () => {
    expect((await revalidatePost(req(undefined))).status).toBe(401);
    expect((await revalidatePost(req(undefined, { authorization: "Bearer nope" }))).status).toBe(
      401,
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("서버에 시크릿이 없으면 항상 401", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");
    expect((await revalidatePost(req(undefined, { authorization: "Bearer " }))).status).toBe(401);
  });

  it("body가 없으면 posts를 무효화한다", async () => {
    const res = await revalidatePost(req(undefined, auth));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.revalidated).toBe(true);
    expect(typeof json.now).toBe("number");
    expect(revalidateTag).toHaveBeenCalledWith("posts", "max");
  });

  it("tags를 주면 그 태그를 무효화한다", async () => {
    await revalidatePost(req(JSON.stringify({ tags: ["posts", `post:${PAGE}`] }), auth));
    expect(revalidateTag.mock.calls).toEqual([
      ["posts", "max"],
      [`post:${PAGE}`, "max"],
    ]);
  });

  it("잘못된 body는 400", async () => {
    expect((await revalidatePost(req("{", auth))).status).toBe(400);
    expect((await revalidatePost(req(JSON.stringify({ tags: "posts" }), auth))).status).toBe(400);
    expect((await revalidatePost(req(JSON.stringify({ tags: [1] }), auth))).status).toBe(400);
  });
});

describe("/api/webhooks/notion", () => {
  const send = (payload: unknown, opts: { sign?: boolean; token?: string } = {}) => {
    const raw = JSON.stringify(payload);
    const headers: Record<string, string> = {};
    if (opts.sign !== false)
      headers["x-notion-signature"] = signNotionBody(raw, opts.token ?? "verif_token");
    return webhookPost(req(raw, headers));
  };
  const pageEvent = (type: string, parent?: object) => ({
    type,
    entity: { id: PAGE, type: "page" },
    data: { parent },
  });

  it("서명 알고리즘이 Notion 형식(sha256=hex)이다", () => {
    // node crypto로 미리 계산한 고정 픽스처
    expect(signNotionBody("{}", "verif_token")).toBe(
      "sha256=42c54cee4dee443938ee88266a9f6a1b0e0be03c26a89254998767c4b92ba4eb",
    );
  });

  it("검증 토큰 요청(서명 없음)은 200이고 무효화하지 않는다", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const res = await send({ verification_token: "secret_abc" }, { sign: false });
    expect(res.status).toBe(200);
    expect(log).toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it("서명이 없거나 틀리면 401", async () => {
    expect((await send(pageEvent("page.created"), { sign: false })).status).toBe(401);
    expect((await send(pageEvent("page.created"), { token: "other" })).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("본문이 바뀌면 서명이 맞지 않는다", async () => {
    const sig = signNotionBody(JSON.stringify(pageEvent("page.created")), "verif_token");
    const res = await webhookPost(
      req(JSON.stringify(pageEvent("page.deleted")), { "x-notion-signature": sig }),
    );
    expect(res.status).toBe(401);
  });

  it("시크릿이 설정되지 않았으면 500", async () => {
    vi.stubEnv("NOTION_WEBHOOK_SECRET", "");
    expect((await send(pageEvent("page.created"))).status).toBe(500);
  });

  it("page.content_updated는 posts와 post:{id}를 무효화한다", async () => {
    const res = await send(pageEvent("page.content_updated", { id: DS, type: "data_source" }));
    expect(res.status).toBe(200);
    expect(revalidateTag.mock.calls).toEqual([
      ["posts", "max"],
      [`post:${PAGE}`, "max"],
    ]);
  });

  it("다른 data source 소속 페이지는 무시한다", async () => {
    await send(
      pageEvent("page.created", {
        id: "99999999-0000-0000-0000-000000000000",
        type: "data_source",
      }),
    );
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("data_source.schema_updated는 posts만 무효화한다", async () => {
    await send({ type: "data_source.schema_updated", entity: { id: DS, type: "data_source" } });
    expect(revalidateTag.mock.calls).toEqual([["posts", "max"]]);
  });

  it("관심 없는 이벤트는 무시한다", async () => {
    await send({ type: "comment.created", entity: { id: PAGE, type: "comment" } });
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe("tagsForEvent", () => {
  it("parent가 database 타입이고 data_source_id가 우리 것이면 통과", () => {
    expect(
      tagsForEvent(
        {
          type: "page.properties_updated",
          entity: { id: PAGE },
          data: { parent: { id: "db", type: "database", data_source_id: DS.replaceAll("-", "") } },
        },
        DS,
      ),
    ).toEqual(["posts", `post:${PAGE}`]);
  });

  it("parent 정보가 없으면 안전하게 무효화한다", () => {
    expect(tagsForEvent({ type: "page.deleted", entity: { id: PAGE } }, DS)).toEqual([
      "posts",
      `post:${PAGE}`,
    ]);
  });
});
