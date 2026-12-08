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
  const secret = process.env.NOTION_WEBHOOK_SECRET;
  const hasVerificationToken =
    !!payload && typeof payload === "object" && "verification_token" in payload;

  // 구독 등록 직후 Notion이 보내는 1회성 요청. 토큰을 로그로 확인해
  // Notion 포털에 입력하고 NOTION_WEBHOOK_SECRET에 저장한다. (docs/DESIGN.md 6장)
  // 서명 헤더 유무와 관계없이, 아직 시크릿이 없을 때(= 등록 단계)는 토큰을 로그하고 200을 돌려준다.
  if (hasVerificationToken && (!signature || !secret)) {
    console.log(
      "[notion-webhook] verification_token:",
      (payload as Record<string, unknown>).verification_token,
    );
    return new Response(null, { status: 200 });
  }

  if (!secret) {
    // 진단용: 값은 남기지 않고 모양(헤더 이름, body 키)만 남긴다.
    console.error("[notion-webhook] NOTION_WEBHOOK_SECRET이 설정되지 않았다.", {
      headers: [...request.headers.keys()],
      bodyKeys: payload && typeof payload === "object" ? Object.keys(payload) : typeof payload,
    });
    return new Response("Server Misconfigured", { status: 500 });
  }
  if (!verifyNotionSignature(raw, signature, secret)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const tags = tagsForEvent(payload, process.env.NOTION_DATA_SOURCE_ID);
  for (const tag of tags) revalidateTag(tag, "max");
  return Response.json({ revalidated: tags });
}
