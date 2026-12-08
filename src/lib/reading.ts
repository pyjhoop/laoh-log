/** 한국어 기술 글 기준 분당 읽는 글자 수(공백 제외). */
const CHARS_PER_MINUTE = 500;

/** 본문 마크다운의 예상 읽기 시간(분, 최소 1). 이미지, 링크 주소, 태그, 마크다운 기호는 세지 않는다. */
export function readingMinutes(markdown: string): number {
  const text = markdown
    .replace(/^```.*$/gm, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*_`~|-]/g, " ");
  const chars = text.replace(/\s+/g, "").length;
  return Math.max(1, Math.round(chars / CHARS_PER_MINUTE));
}
