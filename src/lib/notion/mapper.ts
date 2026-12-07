import { NOTION_PROPS, TYPE_PAGE, TYPE_POST } from "./props";

export type PostMeta = {
  id: string; // Notion page id
  slug: string; // String(unique_id.number)
  title: string;
  date: string; // ISO yyyy-mm-dd
  category: string;
  summary: string;
  tags: string[];
  type: "Post" | "Page";
  thumbnail: string | null; // 프록시 URL 또는 external URL
  lastEdited: string; // ISO, sitemap lastModified용
};

/** mapper가 읽는 최소한의 페이지 모양. SDK의 PageObjectResponse가 이 타입에 대입된다. */
export type NotionPageLike = {
  id: string;
  last_edited_time?: string;
  cover?: FileLike | null;
  properties: Record<string, unknown>;
};

type FileLike =
  | { type: "external"; external: { url: string } }
  | { type: "file"; file: { url: string } }
  | { type?: string; [key: string]: unknown };

type RichText = { plain_text?: string };

function warn(message: string) {
  if (process.env.NODE_ENV !== "test") console.warn(`[notion/mapper] ${message}`);
}

function prop(page: NotionPageLike, name: string, type: string): Record<string, unknown> | null {
  const p = page.properties[name] as { type?: string } | undefined;
  if (!p) {
    warn(`${page.id}: 속성 "${name}"이(가) 없습니다.`);
    return null;
  }
  if (p.type !== type) {
    warn(`${page.id}: 속성 "${name}" 타입이 ${p.type}입니다. (기대: ${type})`);
    return null;
  }
  return p as Record<string, unknown>;
}

const plain = (items: unknown): string =>
  Array.isArray(items) ? (items as RichText[]).map((t) => t.plain_text ?? "").join("") : "";

/** URL에는 number만 쓴다. prefix는 쓰지 않는다. (docs/DESIGN.md 2.4) */
export function mapSlug(page: NotionPageLike): string | null {
  const p = prop(page, NOTION_PROPS.id, "unique_id");
  const n = (p?.unique_id as { number?: number } | undefined)?.number;
  return typeof n === "number" ? String(n) : null;
}

export function imageProxyUrl(pageId: string, source: "thumbnail" | "cover"): string {
  return `/api/notion-image?page=${pageId}&prop=${source}`;
}

function mapThumbnail(page: NotionPageLike): string | null {
  const files = (
    page.properties[NOTION_PROPS.thumbnail] as { type?: string; files?: FileLike[] } | undefined
  )?.files;
  const first = files?.[0] as
    { type: "external"; external: { url: string } } | { type: "file" } | undefined;
  if (first?.type === "external") return first.external.url;
  if (first?.type === "file") return imageProxyUrl(page.id, "thumbnail");

  const cover = page.cover as FileLike | null | undefined;
  if (cover?.type === "external") return (cover as { external: { url: string } }).external.url;
  if (cover?.type === "file") return imageProxyUrl(page.id, "cover");
  return null;
}

/** 필수 속성(id)이 없으면 null. 나머지는 기본값과 경고 로그로 처리한다. */
export function mapPage(page: NotionPageLike): PostMeta | null {
  const slug = mapSlug(page);
  if (!slug) return null;

  const title = plain(prop(page, NOTION_PROPS.title, "title")?.title);
  const date = (prop(page, NOTION_PROPS.date, "date")?.date as { start?: string } | null)?.start;
  const category = (prop(page, NOTION_PROPS.category, "select")?.select as { name?: string } | null)
    ?.name;
  const type = (prop(page, NOTION_PROPS.type, "select")?.select as { name?: string } | null)?.name;
  const tags = prop(page, NOTION_PROPS.tags, "multi_select")?.multi_select as
    { name: string }[] | undefined;

  return {
    id: page.id,
    slug,
    title: title || "제목 없음",
    date: date ? date.slice(0, 10) : (page.last_edited_time ?? "").slice(0, 10),
    category: category ?? "",
    summary: plain(prop(page, NOTION_PROPS.summary, "rich_text")?.rich_text),
    tags: tags?.map((t) => t.name) ?? [],
    type: type === TYPE_PAGE ? TYPE_PAGE : TYPE_POST,
    thumbnail: mapThumbnail(page),
    lastEdited: page.last_edited_time ?? "",
  };
}
