import { ImageResponse } from "next/og";
import { cacheLife } from "next/cache";
import { getAllPosts } from "@/lib/notion/posts";
import { siteConfig } from "@/site.config";

export const OG_SIZE = { width: 1200, height: 630 };

/** 이 글자들만 담은 Noto Sans KR 서브셋을 Google Fonts에서 받는다. 실패하면 null(기본 폰트로 그림). */
async function loadFont(text: string, weight: 700 | 800): Promise<ArrayBuffer | null> {
  "use cache";
  cacheLife("days");
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@${weight}&text=${encodeURIComponent(text)}`,
      )
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** 글 제목 카드. slug가 없거나 못 찾으면 블로그 이름 카드. Notion 이미지(만료 URL)는 쓰지 않는다. */
export async function renderOgImage(slug?: string) {
  const post = slug ? (await getAllPosts()).find((p) => p.slug === slug) : undefined;
  const heading = post?.title ?? siteConfig.title;
  const sub = post ? post.category : siteConfig.description;
  const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  const title = clip(heading, 80);
  const subtitle = clip(sub, 60);
  const brand = clip(siteConfig.title, 40);

  const chars = Array.from(new Set(`${title}${subtitle}${brand}`)).join("");
  const [bold, extra] = await Promise.all([loadFont(chars, 700), loadFont(chars, 800)]);
  const fonts = [
    bold && { name: "Noto Sans KR", data: bold, weight: 700 as const, style: "normal" as const },
    extra && { name: "Noto Sans KR", data: extra, weight: 800 as const, style: "normal" as const },
  ].filter((f) => !!f);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#f6f7f9",
        color: "#111827",
        fontFamily: "Noto Sans KR",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 16, height: 16, borderRadius: 999, background: "#7c3aed" }} />
        <div style={{ fontSize: 32, fontWeight: 800 }}>{brand}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {subtitle && (
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              padding: "6px 18px",
              borderRadius: 999,
              background: "#7c3aed14",
              color: "#7c3aed",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            {subtitle}
          </div>
        )}
        <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.3, letterSpacing: -1.5 }}>
          {title}
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts },
  );
}
