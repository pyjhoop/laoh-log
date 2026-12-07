import { getDataSourceId, notionCall } from "./client";
import { NOTION_PROPS } from "./props";

const UUID_RE = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;
const MAX_PARENT_DEPTH = 10;

/** UUID 형식이면 하이픈 있는 소문자로 정규화하고, 아니면 null. */
export function normalizeUuid(value: string | null): string | null {
  if (!value || !UUID_RE.test(value)) return null;
  const h = value.replace(/-/g, "").toLowerCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

type FileObject =
  | { type: "external"; external: { url: string } }
  | { type: "file"; file: { url: string } }
  | { type?: string };

/** external/file 객체에서 URL을 꺼낸다. http(s)가 아니면 null. */
export function fileUrl(file: FileObject | null | undefined): string | null {
  const url =
    file?.type === "external"
      ? (file as { external: { url: string } }).external.url
      : file?.type === "file"
        ? (file as { file: { url: string } }).file.url
        : null;
  return url && /^https?:\/\//i.test(url) ? url : null;
}

type ParentLike = { type?: string; page_id?: string; block_id?: string };

/**
 * 블록이 속한 페이지 id를 찾는다. 블록은 토글, 콜아웃, 컬럼 안에 중첩될 수 있어
 * parent를 따라 올라간다. 페이지에 닿지 못하면 null.
 */
export async function findOwnerPageId(blockId: string): Promise<string | null> {
  let current = blockId;
  for (let i = 0; i < MAX_PARENT_DEPTH; i++) {
    const block = await notionCall((n) => n.blocks.retrieve({ block_id: current }));
    const parent = (block as { parent?: ParentLike }).parent;
    if (parent?.type === "page_id" && parent.page_id) return normalizeUuid(parent.page_id);
    if (parent?.type === "block_id" && parent.block_id) {
      current = parent.block_id;
      continue;
    }
    return null;
  }
  return null;
}

/** 본문 image 블록의 새 URL. image 블록이 아니면 null. */
export async function resolveBlockImage(blockId: string): Promise<string | null> {
  const block = await notionCall((n) => n.blocks.retrieve({ block_id: blockId }));
  if ((block as { type?: string }).type !== "image") return null;
  return fileUrl((block as unknown as { image: FileObject }).image);
}

/** 페이지의 thumbnail 속성(첫 파일) 또는 cover의 새 URL. */
export async function resolvePageImage(
  pageId: string,
  source: "thumbnail" | "cover",
): Promise<string | null> {
  if (source === "cover") {
    const page = await notionCall((n) => n.pages.retrieve({ page_id: pageId }));
    return fileUrl((page as { cover?: FileObject | null }).cover);
  }
  // 2026-12-01부터는 filter_properties로 지정한 속성만 온다.
  const ds = await notionCall((n) => n.dataSources.retrieve({ data_source_id: getDataSourceId() }));
  const propId = (ds.properties as Record<string, { id: string }>)[NOTION_PROPS.thumbnail]?.id;
  if (!propId) return null;
  const page = await notionCall((n) =>
    n.pages.retrieve({ page_id: pageId, filter_properties: [propId] }),
  );
  const files = (
    (page as { properties?: Record<string, unknown> }).properties?.[NOTION_PROPS.thumbnail] as
      { files?: FileObject[] } | undefined
  )?.files;
  return fileUrl(files?.[0]);
}
