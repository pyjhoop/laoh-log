import { revalidateTag } from "next/cache";
import { isAuthorized, parseTags } from "@/lib/revalidate";

export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("authorization"), process.env.REVALIDATE_SECRET)) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  // body는 선택이다. 비어 있으면 기본 태그(posts).
  let body: unknown = undefined;
  const text = await request.text();
  if (text.trim()) {
    try {
      body = JSON.parse(text);
    } catch {
      return Response.json({ message: "Invalid JSON" }, { status: 400 });
    }
  }
  const tags = parseTags(body);
  if (!tags) return Response.json({ message: "Invalid tags" }, { status: 400 });

  for (const tag of tags) revalidateTag(tag, "max");
  return Response.json({ revalidated: true, tags, now: Date.now() });
}
