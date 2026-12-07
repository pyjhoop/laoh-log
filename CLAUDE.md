# laoh-blog

Notion(공식 API)을 CMS로 쓰는 Next.js 기술 블로그.

## 작업 방식
- **설계와 진행 순서는 `docs/DESIGN.md`가 기준이다.** 작업을 시작하기 전에 꼭 읽는다.
- `docs/DESIGN.md` 9장의 Phase를 순서대로 진행한다. 끝낸 항목은 체크박스(`[x]`)로 표시한다. 진행하면서 정한 내용(캐시 API, 이미지 연결 방식 등)도 문서에 바로 반영한다.
- UI는 `docs/design/*.dc.html`의 마크업, 스타일, 문구를 기준으로 만든다. 이 파일들은 디자인 툴용 HTML이므로 React로 다시 구현한다.
- Notion은 **공식 API만** 쓴다(`@notionhq/client`, `Notion-Version: 2026-12-01`). 비공식 API는 쓰지 않는다.
- `site.config.ts`의 `[대괄호]` 값(블로그 이름, 이름, 링크)과 Notion 토큰은 지어내지 않는다. 필요할 때 사용자에게 물어본다.
- 각 Phase가 끝나면 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`를 돌린다.
- 패키지 매니저는 pnpm.
