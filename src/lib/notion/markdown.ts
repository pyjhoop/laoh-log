import GithubSlugger from "github-slugger";

export type TocItem = { id: string; text: string; depth: 2 | 3 };

/** 코드 펜스 밖의 줄만 변환할 수 있도록 줄 단위로 돌며 펜스 상태를 추적한다. */
export function mapOutsideFences(markdown: string, fn: (line: string) => string): string {
  let fence: string | null = null;
  return markdown
    .split("\n")
    .map((line) => {
      const m = /^\s*(`{3,}|~{3,})/.exec(line);
      if (m) {
        if (!fence) fence = m[1][0];
        else if (m[1][0] === fence) fence = null;
        return line;
      }
      return fence ? line : fn(line);
    })
    .join("\n");
}

/** 페이지 H1은 글 제목 하나만 둔다. 본문 h1은 h2로 낮춘다. */
export function demoteH1(markdown: string): string {
  return mapOutsideFences(markdown, (line) => line.replace(/^#(?=\s)/, "##"));
}

/** 헤딩 텍스트에서 마크업을 벗겨 사람이 읽는 글자만 남긴다. */
function plainHeading(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~]/g, "")
    .replace(/\\(.)/g, "$1")
    .trim();
}

/**
 * h2, h3로 목차를 만든다. id는 rehype-slug와 같은 github-slugger로 만들어서
 * 렌더된 헤딩 id와 일치한다. (한글 헤딩 포함, 중복은 -1, -2)
 * `demoteH1` 이후의 마크다운을 넣어야 h1도 목차에 잡힌다.
 */
export function extractToc(markdown: string): TocItem[] {
  const slugger = new GithubSlugger();
  const toc: TocItem[] = [];
  mapOutsideFences(markdown, (line) => {
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) {
      const text = plainHeading(m[2]);
      const id = slugger.slug(text);
      const depth = m[1].length;
      if (depth === 2 || depth === 3) toc.push({ id, text, depth });
    }
    return line;
  });
  return toc;
}

/**
 * 마크다운의 이미지 URL을 바꾼다. `resolve`가 null을 돌려주면 그대로 둔다.
 * 어떤 URL을 어떤 프록시 URL로 바꿀지는 4장의 방식(A/B/C) 결정 뒤에 정한다.
 */
export function replaceImageUrls(
  markdown: string,
  resolve: (url: string) => string | null,
): string {
  return markdown.replace(
    /(!\[[^\]]*\]\()([^)\s]+)(\))/g,
    (all, pre: string, url: string, post: string) => {
      const next = resolve(url);
      return next ? `${pre}${next}${post}` : all;
    },
  );
}

/**
 * 업로드 이미지는 `<image source="signed-url#notion_record=block.{blockId}.{spaceId}" />`로 온다.
 * 이 fragment에서 block id를 꺼낸다. (docs/DESIGN.md 4장, 방식 A)
 */
export function blockIdFromSource(source: string): string | null {
  const m = /#notion_record=block\.([0-9a-f-]{32,36})\./i.exec(source);
  return m ? m[1] : null;
}

/**
 * 본문의 업로드 이미지(`<image source=...>`)를 프록시 URL을 쓰는 `![alt](url)`로 바꾼다.
 * 이렇게 하면 만료되는 서명 URL이 HTML에 남지 않는다. block id가 없으면 그대로 둔다.
 * external 이미지(`![alt](url)`)는 만료되지 않으므로 건드리지 않는다.
 */
export function proxyUploadedImages(markdown: string): string {
  return markdown.replace(/<image\s+source="([^"]+)"\s*\/?>/g, (all, source: string) => {
    const blockId = blockIdFromSource(source);
    return blockId ? `![](/api/notion-image?block=${blockId})` : all;
  });
}

const BLOCK_CLOSE = /^\s*<\/(?:toggle|callout|columns|column)>\s*$/;
const HTML_VOID = new Set(["br", "hr", "img", "input", "wbr"]);

/**
 * 렌더 전에 Notion 확장 태그를 HTML 파서가 안전하게 읽는 형태로 바꾼다. (코드 펜스 안은 건드리지 않는다)
 * - HTML 파서는 `<bookmark ... />` 같은 자기닫힘을 열린 태그로 읽어 뒤 내용을 삼킨다. 명시적으로 닫는다.
 * - `<p />`(빈 줄 표시)는 지운다.
 * - 프록시되지 않은 `<image source>`는 HTML 파서가 `<img>`로 바꿔 버리므로 마크다운 이미지로 바꾼다.
 */
export function normalizeNotionTags(markdown: string): string {
  let prev = "";
  return mapOutsideFences(markdown, (raw) => {
    // 닫는 블록 태그는 앞에 빈 줄이 있어야 문단에 붙지 않고 독립 HTML 블록이 된다.
    // (문단 안의 `</toggle>`는 HTML 파서가 무시해서 토글이 뒤 내용을 삼킨다)
    const line = BLOCK_CLOSE.test(raw) && prev.trim() !== "" ? `\n${raw}` : raw;
    prev = raw;
    return line.replace(
      /<([a-z][\w-]*)((?:\s+[^<>]*?)?)\s*\/>/gi,
      (all, tag: string, attrs: string) => {
        const name = tag.toLowerCase();
        if (HTML_VOID.has(name)) return all;
        if (name === "p") return "";
        if (name === "image") {
          const src = /source="([^"]+)"/.exec(attrs)?.[1];
          return src ? `![](${src})` : "";
        }
        return `<${tag}${attrs}></${tag}>`;
      },
    );
  });
}
