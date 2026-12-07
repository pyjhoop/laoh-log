import { revalidateTag } from "next/cache";
import { tagsForEvent, verifyNotionSignature } from "@/lib/revalidate";

export async function POST(request: Request) {
  const raw = await request.text();
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad Request", { status: 400 });
  }

  const signature = request.headers.get("x-notion-signature");

  // 구독 등록 직후 Notion이 보내는 1회성 요청(서명 없음). 토큰을 로그로 확인해
  // Notion 포털에 입력하고 NOTION_WEBHOOK_SECRET에 저장한다. (docs/DESIGN.md 6장)
  if (!signature && payload && typeof payload === "object" && "verification_token" in payload) {
    console.log("[notion-webhook] verification_token:", payload.verification_token);
    return new Response(null, { status: 200 });
  }

  const secret = process.env.NOTION_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[notion-webhook] NOTION_WEBHOOK_SECRET이 설정되지 않았다.");
    return new Response("Server Misconfigured", { status: 500 });
  }
  if (!verifyNotionSignature(raw, signature, secret)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const tags = tagsForEvent(payload, process.env.NOTION_DATA_SOURCE_ID);
  for (const tag of tags) revalidateTag(tag, "max");
  return Response.json({ revalidated: tags });
}
