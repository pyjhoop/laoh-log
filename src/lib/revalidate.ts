import { createHmac, timingSafeEqual } from "node:crypto";
import { CACHE_TAGS } from "@/lib/cache";

/** 문자열을 상수 시간으로 비교한다. 길이가 다르면 false. */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** `Authorization: Bearer <secret>` 확인. secret이 비어 있으면 항상 거부한다. */
export function isAuthorized(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false;
  const match = /^Bearer (.+)$/.exec(header);
  return !!match && safeEqual(match[1], secret);
}

/** `/api/revalidate` body의 tags를 검증한다. 없으면 `posts`. 잘못된 값이면 null. */
export function parseTags(body: unknown): string[] | null {
  if (body === null || typeof body !== "object" || !("tags" in body) || body.tags === undefined) {
    return [CACHE_TAGS.posts];
  }
  const tags = body.tags;
  if (!Array.isArray(tags) || tags.length === 0 || tags.length > 50) return null;
  if (!tags.every((t) => typeof t === "string" && t.length > 0 && t.length <= 256)) return null;
  return [...new Set(tags as string[])];
}

/** Notion 웹훅 서명. `sha256=<hex>`, raw body를 verification_token으로 HMAC-SHA256. */
export function signNotionBody(rawBody: string, token: string): string {
  return "sha256=" + createHmac("sha256", token).update(rawBody).digest("hex");
}

export function verifyNotionSignature(
  rawBody: string,
  signature: string | null,
  token: string | undefined,
): boolean {
  if (!token || !signature) return false;
  return safeEqual(signature, signNotionBody(rawBody, token));
}

type NotionEvent = {
  type?: unknown;
  entity?: { id?: unknown; type?: unknown };
  data?: { parent?: { id?: unknown; type?: unknown; data_source_id?: unknown } };
};

const PAGE_EVENTS = new Set([
  "page.created",
  "page.properties_updated",
  "page.content_updated",
  "page.deleted",
  "page.undeleted",
  "page.moved",
  "page.locked",
  "page.unlocked",
]);
const DATA_SOURCE_EVENTS = new Set([
  "data_source.schema_updated",
  "data_source.content_updated",
  "data_source.deleted",
  "data_source.undeleted",
  "data_source.moved",
]);

const norm = (v: unknown) => (typeof v === "string" ? v.replaceAll("-", "").toLowerCase() : "");

/**
 * 이벤트별로 무효화할 태그를 정한다. 우리 data source와 무관하면 빈 배열.
 * 페이지 이벤트에서 parent 정보가 없거나 판단할 수 없으면 안전하게 무효화한다.
 */
export function tagsForEvent(event: unknown, dataSourceId: string | undefined): string[] {
  const e = (event ?? {}) as NotionEvent;
  const type = typeof e.type === "string" ? e.type : "";
  const entityId = typeof e.entity?.id === "string" ? e.entity.id : "";
  const ours = norm(dataSourceId);

  if (DATA_SOURCE_EVENTS.has(type)) {
    return ours && norm(entityId) === ours ? [CACHE_TAGS.posts] : [];
  }
  if (!PAGE_EVENTS.has(type) || !entityId) return [];

  const parent = e.data?.parent;
  if (parent && ours) {
    const ids = [norm(parent.id), norm(parent.data_source_id)];
    const knownOther =
      (parent.type === "data_source" || norm(parent.data_source_id)) && !ids.includes(ours);
    if (knownOther) return [];
  }
  return [CACHE_TAGS.posts, CACHE_TAGS.post(entityId)];
}
