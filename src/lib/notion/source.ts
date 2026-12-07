import { getDataSourceId, notionCall } from "./client";
import { mapPage, type NotionPageLike, type PostMeta } from "./mapper";
import { NOTION_PROPS, STATUS_PUBLIC, TYPE_POST } from "./props";

/**
 * 2026-12-01부터 query 결과의 properties에는 title만 온다.
 * 나머지는 filter_properties(속성 ID)로 지정해야 하므로 스키마를 한 번 읽어 ID를 매핑한다.
 */
async function getFilterPropertyIds(): Promise<string[]> {
  const ds = await notionCall((n) => n.dataSources.retrieve({ data_source_id: getDataSourceId() }));
  const props = ds.properties as Record<string, { id: string }>;
  return Object.values(NOTION_PROPS).map((name) => {
    const id = props[name]?.id;
    if (!id) throw new Error(`Notion DB에 "${name}" 속성이 없습니다.`);
    return id;
  });
}

/** 글 목록 조회 본체. 'use cache' 밖에서 테스트할 수 있도록 분리했다. */
export async function fetchAllPosts(): Promise<PostMeta[]> {
  const dataSourceId = getDataSourceId();
  const filterProperties = await getFilterPropertyIds();
  const posts: PostMeta[] = [];
  let cursor: string | undefined;

  do {
    const res = await notionCall((n) =>
      n.dataSources.query({
        data_source_id: dataSourceId,
        filter_properties: filterProperties,
        filter: { property: NOTION_PROPS.status, select: { equals: STATUS_PUBLIC } },
        sorts: [{ property: NOTION_PROPS.date, direction: "descending" }],
        start_cursor: cursor,
        page_size: 100,
      }),
    );
    for (const page of res.results) {
      if (page.object !== "page" || !("properties" in page)) continue;
      const meta = mapPage(page as unknown as NotionPageLike);
      if (meta) posts.push(meta);
    }
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined;
  } while (cursor);

  return posts;
}

export function filterPosts(all: PostMeta[]): PostMeta[] {
  return all.filter((p) => p.type === TYPE_POST).sort((a, b) => b.date.localeCompare(a.date));
}

export function countCategories(posts: PostMeta[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of posts) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return [
    { name: "전체", count: posts.length },
    ...[...counts].map(([name, count]) => ({ name, count })),
  ];
}
