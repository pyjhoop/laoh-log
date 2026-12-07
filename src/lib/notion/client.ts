import { Client, isNotionClientError } from "@notionhq/client";
import pLimit from "p-limit";

export const NOTION_VERSION = "2026-12-01";
const MAX_CONCURRENCY = 2;
const MAX_RETRIES = 3;
const DEFAULT_RETRY_SECONDS = 1;

let client: Client | null = null;
const limit = pLimit(MAX_CONCURRENCY);

export function getNotionClient(): Client {
  if (client) return client;
  const auth = process.env.NOTION_TOKEN;
  if (!auth) throw new Error("NOTION_TOKEN 환경변수가 없습니다.");
  // SDK 자체 재시도는 끄고 아래 래퍼에서 Retry-After를 지킨다.
  client = new Client({ auth, notionVersion: NOTION_VERSION, retry: false });
  return client;
}

export function getDataSourceId(): string {
  const id = process.env.NOTION_DATA_SOURCE_ID;
  if (!id) throw new Error("NOTION_DATA_SOURCE_ID 환경변수가 없습니다.");
  return id;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type ErrorLike = {
  status?: number;
  code?: string;
  headers?: Headers | Record<string, string>;
};

function isRetryable(err: unknown): err is ErrorLike {
  const e = err as ErrorLike;
  return (
    e?.status === 429 ||
    e?.status === 529 ||
    e?.code === "rate_limited" ||
    e?.code === "service_unavailable"
  );
}

export function retryAfterMs(err: ErrorLike, attempt: number): number {
  const h = err.headers;
  const raw =
    h instanceof Headers ? h.get("retry-after") : (h?.["retry-after"] ?? h?.["Retry-After"]);
  const seconds = Number(raw);
  if (Number.isFinite(seconds) && seconds > 0) return seconds * 1000;
  return DEFAULT_RETRY_SECONDS * 1000 * 2 ** attempt;
}

/**
 * 모든 Notion 호출은 이 래퍼를 거친다.
 * 동시 실행 최대 2개, 429/529는 Retry-After만큼 기다렸다가 최대 3회 재시도한다.
 */
export function notionCall<T>(fn: (notion: Client) => Promise<T>): Promise<T> {
  return limit(async () => {
    const notion = getNotionClient();
    for (let attempt = 0; ; attempt++) {
      try {
        return await fn(notion);
      } catch (err) {
        if (attempt >= MAX_RETRIES || !isRetryable(err)) throw err;
        await sleep(retryAfterMs(err, attempt));
      }
    }
  });
}

export { isNotionClientError };
