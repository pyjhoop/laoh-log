import { writeFileSync } from "node:fs";
import { notionCall } from "../src/lib/notion/client";
import { fetchAllPosts } from "../src/lib/notion/source";
const [post] = await fetchAllPosts();
const md = await notionCall((n) => n.pages.retrieveMarkdown({ page_id: post.id }));
// 서명 토큰(만료되지만 민감정보)은 지우고 fragment(block id)는 남긴다.
md.markdown = md.markdown.replace(/(source="[^"?]*)\?[^"#]*#/g, "$1?X-Amz-Signature=REDACTED#");
writeFileSync("tests/fixtures/sample-markdown.json", JSON.stringify(md, null, 2));
console.log({ truncated: md.truncated, unknown: md.unknown_block_ids, warnings: md.warnings });
