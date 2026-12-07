/** Notion DB 속성명. 속성명을 바꾸면 여기만 고친다. (docs/DESIGN.md 2.2) */
export const NOTION_PROPS = {
  title: "title",
  id: "id",
  date: "date",
  category: "category",
  summary: "summary",
  thumbnail: "thumbnail",
  tags: "tags",
  status: "status",
  type: "type",
} as const;

export const STATUS_PUBLIC = "Public";
export const TYPE_POST = "Post";
export const TYPE_PAGE = "Page";
