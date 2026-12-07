import { siteConfig } from "@/site.config";

const FALLBACK_ORIGIN = "http://localhost:3000";

/** http(s) URL이고 호스트에 [대괄호] 자리표시자가 없을 때만 origin을 돌려준다. */
export function parseOrigin(value: string | undefined | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (/[[\]]/.test(value) || /%5[bd]/i.test(value)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * 사이트의 절대 주소(origin). `NEXT_PUBLIC_SITE_URL` 우선, 다음 `siteConfig.url`.
 * 둘 다 유효하지 않으면(예: `https://[도메인]`) 개발용 `http://localhost:3000`을 쓴다.
 * 실제 도메인을 지어내지 않는다. 배포 전에 siteConfig.url 또는 환경변수를 채워야 한다.
 */
export function getSiteUrl(): string {
  return (
    parseOrigin(process.env.NEXT_PUBLIC_SITE_URL) ?? parseOrigin(siteConfig.url) ?? FALLBACK_ORIGIN
  );
}

export function absoluteUrl(path: string): string {
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}
