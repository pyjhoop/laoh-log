import { ExternalLink } from "lucide-react";
import { cacheLife } from "next/cache";
import { Children, isValidElement, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { MarkdownAsync, type Components, type Options } from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeShiki from "@shikijs/rehype";
import remarkGfm from "remark-gfm";
import { CACHE_PROFILE } from "@/lib/cache";
import { normalizeNotionTags } from "@/lib/notion/markdown";
import { Callout } from "./Callout";

// 허용하는 Notion 확장 태그와 속성. 나머지 태그는 sanitize가 벗겨내고 자식만 남긴다. (docs/DESIGN.md 5.3)
const NOTION_TAGS = ["callout", "toggle", "columns", "column", "bookmark", "unknown"];
const sanitizeSchema = {
  ...defaultSchema,
  // rehype-slug가 sanitize 뒤에 id를 붙이므로 clobber prefix는 필요 없다.
  clobberPrefix: "",
  tagNames: [...(defaultSchema.tagNames ?? []), ...NOTION_TAGS, "span", "u"],
  attributes: {
    ...defaultSchema.attributes,
    callout: ["icon", "color"],
    bookmark: ["source"],
    unknown: ["url", "alt"],
    span: ["color"],
  },
};

const KNOWN_TAGS = new Set([...(sanitizeSchema.tagNames ?? [])]);

function warnUnknownTags(markdown: string) {
  if (process.env.NODE_ENV === "production") return;
  const seen = new Set<string>();
  for (const m of markdown.matchAll(/<([a-z][\w-]*)[\s>/]/gi)) {
    const tag = m[1].toLowerCase();
    if (!KNOWN_TAGS.has(tag) && !seen.has(tag)) {
      seen.add(tag);
      console.warn(`[Markdown] 알 수 없는 태그 <${tag}>: 자식만 렌더링합니다.`);
    }
  }
}

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function LinkCard({ url, label }: { url: unknown; label?: string }) {
  const href = safeHttpUrl(url);
  if (!href) return null;
  const { hostname } = new URL(href);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="card bg-surface border-border my-5 flex items-center gap-3.5 rounded-xl border px-5 py-4 no-underline"
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-[1.5] font-bold">
          {label || hostname}
        </span>
        <span className="text-muted block truncate text-[13px] leading-[1.5]">{href}</span>
      </span>
      <ExternalLink size={18} aria-hidden className="text-muted shrink-0" />
    </a>
  );
}

/** 첫 자식(텍스트나 요소)을 제목으로, 나머지를 내용으로 쓴다. */
function Toggle({ children }: { children?: ReactNode }) {
  const [first, ...rest] = Children.toArray(children).filter(
    (c) => !(typeof c === "string" && c.trim() === ""),
  );
  const summary = typeof first === "string" ? first.trim() : isValidElement(first) ? first : null;
  return (
    <details className="bg-soft my-5 rounded-xl px-5 py-3.5">
      <summary className="cursor-pointer font-bold">{summary}</summary>
      <div className="mt-3">{rest}</div>
    </details>
  );
}

const components = {
  callout: Callout,
  toggle: Toggle,
  columns: ({ children }: { children?: ReactNode }) => (
    <div className="my-5 flex flex-wrap gap-6">{children}</div>
  ),
  column: ({ children }: { children?: ReactNode }) => (
    <div className="min-w-0 flex-[1_1_240px]">{children}</div>
  ),
  bookmark: ({ source }: { source?: string }) => <LinkCard url={source} />,
  unknown: ({ url, alt }: { url?: string; alt?: string }) => <LinkCard url={url} label={alt} />,
  // 이미지: 만료되지 않는 프록시/external URL만 들어온다. next/image는 쓰지 않는다(4장).
  img: ({ src, alt }: ComponentPropsWithoutRef<"img">) =>
    typeof src === "string" ? (
      <span className="my-6 block">
        {/* eslint-disable-next-line @next/next/no-img-element -- 프록시 URL이라 next/image를 쓰지 않는다(DESIGN.md 4장) */}
        <img
          src={src}
          alt={alt ?? ""}
          loading="lazy"
          decoding="async"
          className="block h-auto max-w-full rounded-xl"
        />
        {alt && <span className="text-muted mt-2 block text-center text-sm">{alt}</span>}
      </span>
    ) : null,
  a: ({ href, children }: ComponentPropsWithoutRef<"a">) => {
    const external = typeof href === "string" && /^https?:\/\//.test(href);
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
  table: ({ children }: ComponentPropsWithoutRef<"table">) => (
    <div className="my-5 overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
} as unknown as Components;

const options: Pick<Options, "remarkPlugins" | "rehypePlugins" | "remarkRehypeOptions"> = {
  remarkPlugins: [remarkGfm],
  remarkRehypeOptions: { allowDangerousHtml: true },
  rehypePlugins: [
    rehypeRaw,
    [rehypeSanitize, sanitizeSchema],
    rehypeSlug,
    // 코드 블록 배경은 항상 어두운 --code-bg라서 테마는 github-dark 하나만 쓴다. 모르는 언어는 text로 처리한다.
    [rehypeShiki, { theme: "github-dark", fallbackLanguage: "text" }],
  ],
};

/**
 * Notion-flavored Markdown(v2)을 렌더링한다. 서버 컴포넌트(shiki가 비동기).
 * 변환 비용이 크고 shiki가 비동기 로딩을 해서, 렌더 결과 자체를 캐시한다(같은 markdown이면 같은 결과).
 * 태그 무효화는 필요 없다. 글이 바뀌면 markdown 인자가 바뀌어 새 캐시 키가 된다.
 */
export async function Markdown({ markdown }: { markdown: string }) {
  "use cache";
  cacheLife(CACHE_PROFILE);
  warnUnknownTags(markdown);
  return (
    <div className="prose-post">
      <MarkdownAsync {...options} components={components}>
        {normalizeNotionTags(markdown)}
      </MarkdownAsync>
    </div>
  );
}
