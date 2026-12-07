import { getAllPosts } from "@/lib/notion/posts";
import {
  findOwnerPageId,
  normalizeUuid,
  resolveBlockImage,
  resolvePageImage,
} from "@/lib/notion/image";

// Notion 파일 URL은 1시간 뒤 만료되므로 그보다 짧게 캐시한다. (docs/DESIGN.md 4장)
const CACHE_CONTROL = "public, max-age=1800, s-maxage=1800";

const notFound = () => new Response("Not Found", { status: 404 });
const badRequest = () => new Response("Bad Request", { status: 400 });

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const pageParam = params.get("page");
  const blockParam = params.get("block");

  // 둘 중 정확히 하나만 받는다.
  if (!!pageParam === !!blockParam) return badRequest();

  const publicIds = new Set((await getAllPosts()).map((p) => normalizeUuid(p.id)));

  let target: string | null;
  try {
    if (pageParam) {
      const pageId = normalizeUuid(pageParam);
      const prop = params.get("prop");
      if (!pageId || (prop !== "thumbnail" && prop !== "cover")) return badRequest();
      if (!publicIds.has(pageId)) return notFound();
      target = await resolvePageImage(pageId, prop);
    } else {
      const blockId = normalizeUuid(blockParam);
      if (!blockId) return badRequest();
      const owner = await findOwnerPageId(blockId);
      if (!owner || !publicIds.has(owner)) return notFound();
      target = await resolveBlockImage(blockId);
    }
  } catch (err) {
    console.error("[notion-image]", err);
    // 존재하지 않거나 접근 권한이 없는 id는 404, 나머지는 502.
    const code = (err as { code?: string }).code;
    return code === "object_not_found" || code === "validation_error"
      ? notFound()
      : new Response("Bad Gateway", { status: 502 });
  }

  if (!target) return notFound();
  return new Response(null, {
    status: 302,
    headers: { Location: target, "Cache-Control": CACHE_CONTROL },
  });
}
