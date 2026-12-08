# laoh-blog 설계 문서

Notion을 CMS로 쓰는 개인 기술 블로그. Next.js(App Router)로 새로 만들고, Notion **공식 API**로 글을 가져오며, 새 글과 수정 사항은 **10분 안에** 사이트에 반영된다.

- 참고 프로젝트: [morethan-log](https://github.com/morethanmin/morethan-log). 구조만 참고한다. 그 프로젝트는 비공식 API(`notion-client`, `react-notion-x`)와 Pages Router를 쓰지만, 이 프로젝트는 쓰지 않는다.
- 디자인 원본: `docs/design/Main.dc.html`(목록), `docs/design/Post.dc.html`(상세). 캔버스 원본은 https://claude.ai/artifact/HB3ZyUzyHHN6fynP41KVHw 에 있다. 목록은 캔버스의 "글 목록 v3 (3단, 보라)" 보드가 `Main.dc.html`에 해당한다(3.4).
  - 이 파일들은 디자인 툴용 HTML이다(`<x-dc>`, `{{ }}` 템플릿, `<sc-for>`). 그대로 쓰지 말고 **마크업, 인라인 스타일, CSS 변수, 문구를 참고해서** React 컴포넌트로 다시 만든다.
- 개발 순서는 맨 아래 **9. 개발 단계**를 따른다. 각 단계의 체크박스를 채워 가며 진행한다.

---

## 1. 기술 스택

| 영역          | 선택                                                                           | 비고                                                             |
| ------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| 프레임워크    | Next.js 최신 안정 버전, App Router, TypeScript strict                          | `create-next-app@latest`                                         |
| 패키지 매니저 | pnpm                                                                           |                                                                  |
| 스타일        | Tailwind CSS v4와 CSS 변수                                                     | 디자인 토큰은 `globals.css`의 CSS 변수로 둔다 (3장)              |
| 폰트          | `next/font/google`로 Noto Sans KR(400/500/700/800), JetBrains Mono(400/500)    |                                                                  |
| 테마          | `next-themes` (`attribute="class"`, 다크일 때 `.dark`)                         | 기본값은 system                                                  |
| Notion        | `@notionhq/client` **v5.11 이상**, `Notion-Version: 2026-12-01`                | `pages.retrieveMarkdown`, `dataSources.query`                    |
| 본문 렌더링   | `react-markdown`, `remark-gfm`, `rehype-raw`, `rehype-slug`, `@shikijs/rehype` | Notion-flavored Markdown(v2)의 확장 태그는 컴포넌트로 연결 (5.3) |
| 댓글          | giscus (`@giscus/react`)                                                       |                                                                  |
| 테스트        | Vitest                                                                         | 매퍼와 마크다운 변환 위주                                        |
| 배포          | Vercel                                                                         |                                                                  |
| 주기 작업     | GitHub Actions cron (`*/10 * * * *`)                                           | Vercel Hobby 크론은 하루 1회만 가능해서 쓰지 않는다              |

> Next.js의 캐시 API는 버전마다 다르다(`unstable_cache`, `'use cache'`/`cacheTag`/`cacheLife` 등). **설치한 버전의 공식 문서를 먼저 확인**하고 6장의 원칙(데이터 캐시 600초, 태그 무효화)을 그 버전의 API로 구현한다.
>
> **결정 (Phase 0, Next.js 16.5.0 문서 확인):** `next.config.ts`에서 `cacheComponents: true`를 켠다. (`partialPrefetching`은 Phase 5에서 **껐다**. 아래 Phase 5 결정 참고) 캐시 방식은 아래와 같다.
>
> - 데이터 함수는 `'use cache'` + `cacheLife(CACHE_PROFILE)` + `cacheTag(...)`로 감싼다. `CACHE_PROFILE`(`"blog"`)과 태그 상수는 `src/lib/cache.ts`에 있다. `cacheLife`/`cacheTag`는 `'use cache'` 스코프 안에서 직접 호출해야 해서 상수만 모아 둔다.
> - `blog` 프로필은 `next.config.ts`의 `cacheLife`에 정의한다(`stale 300`, `revalidate 600`, `expire 86400`). 600초 재검증은 이 값이 맡는다.
> - Cache Components에서는 `export const revalidate`, `dynamic`, `fetchCache` 같은 라우트 세그먼트 설정을 쓰면 에러가 난다. 6장의 "페이지 revalidate = 600초"는 **데이터 캐시의 `cacheLife`로 대신한다.** `dynamicParams`는 Cache Components에서 쓸 수 없고(없는 slug는 `notFound()`로 처리), `generateStaticParams`는 Phase 5에서 정했다(Phase 5 결정 참고).
> - 태그 무효화는 Route Handler에서 `revalidateTag(tag, 'max')`를 쓴다(두 번째 인자 필수, stale-while-revalidate). `updateTag`는 Server Action에서만 되므로 웹훅과 `/api/revalidate`에는 쓰지 않는다.
> - `typecheck` 스크립트는 `next typegen && tsc --noEmit`이다(`PageProps`, `LayoutProps` 타입이 typegen으로 생성된다).
> - 설치된 Next.js 문서는 `node_modules/next/dist/docs/`에 있다. Next.js 코드를 쓰기 전에 여기를 먼저 확인한다.

---

## 2. Notion 구성

### 2.1 연동 준비 (사용자가 직접 할 일)

1. Notion 개발자 포털에서 **internal integration(connection)**을 만들고, 권한은 Read content만 준다. 토큰을 `NOTION_TOKEN`에 넣는다.
2. 블로그 DB 페이지에서 `...` → 연결(Connections) → 방금 만든 integration을 추가한다.
3. DB에 **ID 타입 속성**을 추가하고 이름을 `id`로 둔다(2.4). prefix는 비워 둬도 된다.
4. **data source ID**를 `NOTION_DATA_SOURCE_ID`에 넣는다.
   - DB 메뉴에서 data source ID를 복사하거나, `GET /v1/databases/{database_id}`의 `data_sources[0].id`를 쓴다.
   - 2025-09-03 버전부터 DB 조회는 database가 아니라 **data source** 단위다.
5. DB를 "웹에 공유"할 필요는 없다.

### 2.2 DB 스키마

| 속성명      | 타입                         | 필수 | 용도                                                                                      |
| ----------- | ---------------------------- | ---- | ----------------------------------------------------------------------------------------- |
| `title`     | title                        | ✔    | 글 제목                                                                                   |
| `id`        | **ID**(unique_id, 자동 증가) | ✔    | URL `/{번호}`. 예: `/12`. **직접 쓰지 않는다** (2.4)                                      |
| `date`      | date                         | ✔    | 발행일. 내림차순 정렬                                                                     |
| `category`  | select                       | ✔    | Backend / Spring / Database / Infra / CS / 회고 …                                         |
| `summary`   | rich_text                    |      | 카드 요약, meta description                                                               |
| `thumbnail` | files                        |      | 카드 썸네일. 없으면 페이지 cover를 쓰고, 그것도 없으면 썸네일 없음                        |
| `tags`      | multi_select                 |      | 화면에는 아직 안 쓴다. SEO 키워드용                                                       |
| `status`    | select                       | ✔    | `Public`만 노출. `Draft`, `Private`는 숨김                                                |
| `type`      | select                       | ✔    | `Post`는 목록에 나옴. `Page`(About 같은 정적 페이지)는 목록에서 빠지고 `/{slug}`로만 접근 |

- `status`를 Notion의 status 타입이 아니라 **select**로 두는 이유: 2026-12-01 버전에서 status 필터가 그룹 필터로 바뀌는 등 동작이 달라져서 select가 단순하다.
- 속성명은 코드의 `NOTION_PROPS` 상수 한 곳에서 관리한다.

### 2.4 URL(slug)은 Notion ID 속성으로 자동 생성

- 글마다 slug를 직접 쓰지 않는다. Notion의 **ID 속성**(속성 타입 "ID", API 타입 `unique_id`)이 매기는 번호를 그대로 URL에 쓴다.
  - Notion이 행을 만들 때 1, 2, 3… 순서로 번호를 자동으로 붙인다. 기존 행에도 번호가 매겨진다.
  - 번호는 바뀌거나 재사용되지 않는다. 그래서 **URL이 영구적이고 slug 변경으로 링크가 깨질 일이 없다.**
- API 응답은 `{ type: "unique_id", unique_id: { prefix: string | null, number: number } }` 형태다.
  - **URL에는 `number`만 쓴다.** 예: `/12`
  - prefix(예: `POST-`)를 설정해도 URL에는 넣지 않는다. 화면에도 보여주지 않는다.
- 코드에서 `slug = String(unique_id.number)`로 만든다. 라우트는 `src/app/[slug]/`를 유지한다.
  - `[slug]`가 `^\d+$`에 맞지 않으면 바로 `notFound()`한다.
  - 글을 찾을 때는 캐시된 `getAllPosts()`에서 번호로 찾는다. 공식 API의 `unique_id` 필터로 직접 조회할 수도 있지만 쓸 필요는 없다.
- `type=Page`(About 등)도 같은 규칙으로 `/{번호}`가 된다. 헤더의 About 링크는 지금처럼 `/#about` 앵커를 쓴다.
- 숫자 URL은 검색엔진에 키워드를 주지 못한다. 대신 `<title>`, description, OG에 제목과 요약을 충분히 넣는다(8장).

### 2.3 공식 API 사용 규칙 (2026-12-01 기준)

- **목록 조회:** `POST /v1/data_sources/{id}/query` (SDK `notion.dataSources.query`)
  - filter: `status = Public` AND `type = Post`. sort: `date` 내림차순.
  - **2026-12-01부터 결과의 `properties`에는 title만 들어온다.** 나머지 속성은 `filter_properties`로 꼭 지정해야 한다.
    - 속성 ID가 필요하면 `dataSources.retrieve`로 스키마를 한 번 읽어 매핑하고, 그 결과를 캐시한다.
  - 페이지네이션은 `next_cursor`/`start_cursor`로 끝까지 돈다.
- **본문 조회:** `GET /v1/pages/{page_id}/markdown` (SDK `notion.pages.retrieveMarkdown`)
  - 응답: `{ markdown, truncated, unknown_block_ids[] }`. v2(Notion-flavored Markdown)가 기본이다.
  - `truncated: true`이면 `unknown_block_ids`를 `page_id` 자리에 넣어 나머지를 이어서 받는다. 블로그 글에서는 드물다.
  - 북마크, 임베드, 링크 미리보기는 `<unknown url="..." alt="..."/>`로 온다. 링크 카드로 렌더링한다.
- **요청 한도:** 연결당 평균 3 req/s(분당 180회), data source query는 따로 약 3 req/s.
  - 모든 호출은 `lib/notion/client.ts`의 래퍼를 거친다. 동시 실행은 최대 2개로 제한하고(p-limit), 429/529가 오면 `Retry-After`만큼 기다렸다가 최대 3회 다시 시도한다.
- **파일 URL:** Notion에 올린 파일(`type: "file"`) URL은 **1시간 뒤 만료된다.** 캐시하거나 HTML에 그대로 넣으면 안 된다. 4장의 이미지 프록시를 거친다. `type: "external"` URL은 만료되지 않으므로 그대로 쓴다.

참고 문서:

- https://developers.notion.com/reference/retrieve-page-markdown
- https://developers.notion.com/guides/data-apis/notion-flavored-markdown
- https://developers.notion.com/guides/get-started/upgrade-guide-2026-12-01
- https://developers.notion.com/reference/file-object
- https://developers.notion.com/reference/request-limits
- https://developers.notion.com/reference/webhooks

---

## 3. 디자인 시스템 (디자인 원본에서 추출)

### 3.1 CSS 변수

```css
:root {
  --bg: #f6f7f9;
  --surface: #ffffff;
  --text: #111827;
  --text-2: #374151;
  --text-3: #4b5563;
  --muted: #6b7280;
  --border: #e5e7eb;
  --border-strong: #d1d5db;
  --border-hover: #c9cfd8;
  --soft: #f3f4f6;
  --thumb: #eef0f3;
  --code-bg: #111827;
  --code-border: #111827;
  --accent: #7c3aed;
  --accent-text: #7c3aed;
  --accent-soft: #7c3aed14; /* 8% */
  --on-accent: #ffffff;
}
.dark {
  --bg: #0f1115;
  --surface: #171a21;
  --text: #e6e8eb;
  --text-2: #c9cdd4;
  --text-3: #a8aeb8;
  --muted: #8f96a2;
  --border: #262b35;
  --border-strong: #363c48;
  --border-hover: #444b59;
  --soft: #222630;
  --thumb: #20242c;
  --code-bg: #0b0d11;
  --code-border: #262b35;
  --accent: #7c3aed;
  --accent-text: #a78bfa;
  --accent-soft: #a78bfa26; /* 15% */
  --on-accent: #ffffff;
}
```

Tailwind v4에서는 `@theme inline`으로 위 변수를 색상 토큰(`bg-surface`, `text-muted` 등)에 연결한다.

### 3.2 공통 규칙

- 컨테이너는 `max-width: 1360px`, 좌우 padding 32px(모바일 16px).
- 카드 radius 16px, 버튼과 입력창 radius 10px, 배지 radius 999px.
- 클릭할 수 있는 요소는 최소 44×44px.
- 카드 hover: `border-color: var(--border-hover)`, `box-shadow: 0 6px 20px rgba(17,24,39,.06)`, `translateY(-1px)`, 0.15s.
- 아이콘은 lucide 스타일 stroke 2px. 이모지는 쓰지 않는다. `lucide-react`를 써도 된다.
- 접근성: 링크는 `<a>`, 동작은 `<button>`. 아이콘만 있는 버튼에는 `aria-label`. 현재 페이지에는 `aria-current="page"`, 선택된 카테고리에는 `aria-pressed`.
- 레이아웃은 flex-wrap이라 좁은 화면에서는 사이드바가 본문 위나 아래로 자연스럽게 내려간다.

### 3.3 헤더와 푸터 (모든 페이지 공통)

- 헤더: 높이 72px, `surface` 배경, 아래쪽 border.
  - 왼쪽: 블로그 이름(22px, weight 800, `letter-spacing:-0.02em`).
  - 오른쪽 nav: `글`(/), `About`(/#about), GitHub 아이콘 링크, 테마 토글 버튼.
- 푸터: 위쪽 border. 문구는 `© {year} {name}. Notion으로 작성하고 Next.js로 만들었습니다.` (13px, muted)

### 3.4 목록 페이지 `/` (`docs/design/Main.dc.html`)

> 2026-12-08 목록을 **v3(3단 위젯 레이아웃, 보라 강조색)**로 바꿨다. 캔버스의 "글 목록 v3 (3단, 보라)" 보드가 원본이고, 이전 목록(v1)과 한 열 제안(v2) 보드는 참고용으로 남겨 두었다.

- `main`은 flex-wrap, gap 24px, padding `32px 32px 64px`. 세 단 모두 카드(surface, border, radius 16)로 된 위젯을 쌓는다.
  - **왼쪽 aside**(`flex: 1 1 250px`, gap 16px):
    - `ProfileCard`(`id="about"`): 가운데 정렬. 92px 둥근 사각형(radius 24) 아바타에 `--accent` 3px 테두리, 이름(18px, 800), 직함(13px, muted), 소개(14px, line-height 1.65), GitHub·Email·RSS(`/feed.xml`) 아이콘 버튼(44×44). 내용은 `site.config.ts`에서 읽는다.
    - `SearchInput`: 카드 안의 검색창. 높이 44px, 돋보기 아이콘, placeholder "제목, 내용 검색".
    - `CategoryNav`: 위젯 제목 "카테고리"(LayoutGrid 아이콘). 버튼마다 폴더 아이콘, 이름, 글 개수(mono 12px). 선택된 버튼은 `--accent-soft` 배경, `--accent-text` 글자, bold.
    - 위젯 제목(`WidgetTitle`)은 accent-text 아이콘 16px + 14px bold + 아래 구분선.
  - **가운데**(`flex: 999 1 560px`, gap 16px):
    - 제목줄: H1(26px, 800)은 "전체 글", 카테고리 이름, 또는 날짜를 골랐으면 "M월 D일 글". 옆에 `(N)`(16px, muted). 아래 border-strong 구분선. 필터가 걸려 있으면 오른쪽에 조건(`카테고리 · YYYY.MM.DD · "q"`)과 "전체 보기" 버튼.
    - `PostCard`(padding `24px 28px`): 제목(20px, 700) + 최근 7일 안의 글이면 **NEW** 배지(accent 배경, 11px, 800). 요약(15px, line-height 1.7, 두 줄까지). 구분선 아래 메타 줄(13px): 폴더 아이콘 + 카테고리(accent-text, 600), 달력 아이콘 + 날짜(mono 12px). 썸네일이 있으면 오른쪽에 168×112 이상, radius 12. hover 때 제목이 accent-text.
    - 결과가 없으면 점선 박스에 "검색 결과가 없습니다."
    - `Pagination`: 한 페이지 **6개**. 44px 네모 이전/다음 아이콘 버튼과 숫자 버튼. 현재 페이지는 accent로 채운다.
  - **오른쪽 aside**(`flex: 1 1 250px`, gap 16px). 좁은 화면에서 아래로 내려가면 `auto-fit minmax(250px, 1fr)` 그리드라 위젯이 나란히 선다:
    - `Calendar`: 위젯 제목 "캘린더". `« 2026/12 »`로 달을 넘긴다(로컬 상태). 일요일 시작, 일요일 머리글은 빨강. 글을 쓴 날은 accent-soft 배경 + accent-text bold 버튼이고, 누르면 `?date=`로 그날 글만 보고 다시 누르면 해제한다. 고른 날은 accent로 채우고, 오늘은 accent-text 테두리. 칸 높이는 34px(폭 때문에 44px 규칙의 예외). 아래에 범례 "글을 쓴 날. 누르면 그날 글만 봅니다."
    - `RecentPosts`: 위젯 제목 "최근 글". 최신 5개의 제목(14px, 두 줄까지)과 날짜(mono 12px).
  - 방문자 수, 최근 댓글, 태그, 방명록 위젯은 넣지 않는다(10장).
- 필터, 검색, 페이지 이동은 **클라이언트에서** 처리한다.
  - 서버는 Public Post 메타데이터 전체를 props로 넘긴다.
  - 상태는 URL 쿼리(`?category=Spring&date=2026-12-02&q=redis&page=2`)에 두고 `useSearchParams`로 읽는다. Suspense로 감싼다. 카테고리, 날짜, 검색은 함께 걸 수 있다.
  - "오늘"(NEW 배지, 캘린더 표시)은 브라우저 로컬 날짜로 계산한다. 목록은 `useSearchParams` 때문에 클라이언트에서 렌더링되므로 ISR 캐시 시점과 무관하다.
  - 서버 컴포넌트에서 `searchParams`를 읽지 않는다. 읽으면 동적 렌더링이 되어 ISR이 깨진다.
  - 검색 대상은 title, summary, tags.

### 3.5 상세 페이지 `/[slug]` (`docs/design/Post.dc.html`)

> 2026-12-08 목록 v3에 맞춰 상세도 v3로 바꿨다. 캔버스의 "글 상세 v3" 보드가 원본이다.

- `main`은 flex-wrap, gap 24px, padding `32px 32px 64px`. 본문(`flex: 999 1 640px`, gap 16px)과 aside(`flex: 1 1 280px`, gap 16px, `lg` 이상에서 sticky `top: 24px`, `padding-top: 60px`).
- 본문 열 구성:
  1. "← 목록으로" 링크(15px, 500, text-3, hover 때 accent-text)
  2. `article` 카드(`id="post-article"`, 목차의 읽은 정도 기준): radius 20px, padding `48px clamp(24px, 6vw, 72px) 56px`.
     - 머리 영역 아래에 구분선(padding-bottom 24px).
     - 카테고리 배지: 폴더 아이콘 + 이름, accent-soft 배경, accent-text 글자, 13px, 700. 누르면 `/?category=X`로 간다.
     - H1: 38px, 800, line-height 1.35, `letter-spacing:-0.025em`.
     - 메타(14px, muted, 아이콘과 함께): 28px 둥근 사각형 아바타(accent 2px 테두리) + 작성자(600), 달력 아이콘 + 날짜(mono 13px), 시계 아이콘 + "약 N분"(`lib/reading.ts`, 공백 제외 500자/분, 최소 1분).
     - 대표 이미지: 높이 360px, radius 14px, `object-fit: cover`. thumbnail이나 cover가 있을 때만 보여준다.
     - 본문 타이포그래피:
       - 문단 17px, line-height 1.85, 블록 간격 20px
       - h2 26px/800, 위쪽 margin 20px. h3 21px/700
       - 인라인 코드: JetBrains Mono 15px, padding `2px 6px`, radius 6px, soft 배경
       - 코드 블록: `--code-bg` 배경, padding 24px, radius 12px, 14px, line-height 1.75, 가로 스크롤. shiki 테마는 github-dark 계열
       - 목록: padding-left 22px, 항목 간격 8px
       - 콜아웃: accent-soft 배경, info 아이콘(accent-text), padding `20px 22px`, radius 12px, 16px
  3. `PrevNextNav`: 2열 카드. 40px 둥근 사각형 화살표 아이콘(accent-soft) + "이전 글"(더 오래된 글) / "다음 글"(더 최근 글, 오른쪽 정렬, 아이콘 오른쪽) + 제목(16px, 700, hover 때 accent-text). 없으면 soft 아이콘과 muted 글자로 "아직 다음 글이 없습니다"처럼 비활성 문구를 보여준다.
  4. `Comments`(`id="comments"`): 위젯 카드 안에 제목 "댓글"(말풍선 아이콘)과 giscus. 테마는 사이트 테마를 따른다.
- aside 구성 (위젯 제목은 목록과 같은 `WidgetTitle`):
  - `TOC`:
    - 제목줄: 목록 아이콘 + "목차" + 오른쪽에 읽은 정도 `N%`(mono 12px, accent-text). 아래 4px 진행 막대(soft 바탕, accent 채움). 읽은 정도는 `article`이 화면을 지나간 비율이다.
    - 항목: h2와 h3로 만든다. 왼쪽 2px 세로선(border) 위에 항목을 두고, h2는 `01`, `02` 번호(mono 12px, muted)와 14px/500, h3는 번호 없이 들여쓰기(42px) 13px.
    - 현재 섹션: 세로선이 accent, accent-soft 배경, accent-text, 700. 이미 지나간 섹션은 text-2, 아직 안 읽은 섹션은 text-3.
    - 현재 섹션은 스크롤 위치로 정한다. 화면 위 120px 안으로 들어온 마지막 헤딩이고, 페이지 끝이면 마지막 헤딩이다. 스크롤마다 `requestAnimationFrame`으로 한 번만 계산한다.
    - 항목이 많으면 목록만 `min(60vh, 560px)` 높이에서 스크롤된다. 항목 높이는 36px 이상.
    - 아래에 "맨 위로"와 "댓글로"(`#comments`) 버튼(높이 40px, 2열).
  - `RelatedPosts`: 제목은 "{카테고리}의 다른 글"(폴더 아이콘). 같은 카테고리의 최신 글 3개(현재 글 제외), 제목(14px, 500) + 날짜(mono 12px).
- `html { scroll-behavior: smooth }`. 헤딩 id는 `rehype-slug`가 만든다. 한글 헤딩도 앵커 id가 제대로 만들어지는지 확인한다.

---

### Phase 2에서 확인한 사실 (실제 응답 기준)

- `dataSources.query`에 `filter_properties`를 쓰면 **title도 속성 ID(`"title"`)로 넣어야** 결과에 포함된다. 속성 ID는 `dataSources.retrieve` 결과를 그대로 쓴다(URL 인코딩된 채로 온다).
- 설치된 SDK(`@notionhq/client` 5.34.0)의 기본 버전은 2025-09-03이라 `client.ts`에서 `notionVersion: "2026-12-01"`을 직접 지정한다. SDK 자체 재시도는 끄고(`retry: false`) 래퍼에서 처리한다.
- `retrieveMarkdown`의 북마크는 `<unknown>`이 아니라 `<bookmark source="..."/>`로 온다. 확장 태그는 `<callout icon color>`, `<toggle>`(첫 줄이 제목), `<columns><column>`, `<b>`, `<i>`, `<s>`, `<code>`, `<image source="..."/>`, 빈 줄은 `<p />`. 5.3의 태그 목록은 이 fixture 기준으로 정한다.
- **이미지 형태:** external 이미지는 `![caption](url)`로 원래 URL 그대로 온다. 업로드 이미지는 `<image source="{signed-url}#notion_record=block.{blockId}.{spaceId}" />`로 온다. 서명 URL 뒤 fragment에 **block id가 들어 있다.**
- 코드는 `source.ts`(캐시와 무관, 스크립트로 실행 가능)와 `posts.ts`(`'use cache'` 래퍼)로 나눴다. fixture는 `node --env-file=.env.local node_modules/tsx/dist/cli.mjs scripts/fetch-fixture.mts`로 다시 받는다(서명 토큰은 스크립트가 지운다).

---

## 4. 이미지 프록시 (만료되는 Notion 파일 URL 대응)

**문제:** Notion에 올린 파일 URL은 1시간 뒤 만료되는데, ISR로 캐시된 HTML은 그보다 오래 남을 수 있다.

**원칙:** HTML에는 만료되는 URL을 절대 넣지 않는다. 대신 안정적인 프록시 URL을 넣는다.

```
/api/notion-image?page={pageId}&prop=thumbnail   # files 속성
/api/notion-image?page={pageId}&prop=cover       # 페이지 cover
/api/notion-image?block={blockId}                # 본문 image 블록
```

- 라우트 핸들러 동작:
  1. Notion API로 **새 signed URL**을 받는다. 속성/커버는 `pages.retrieve`, 블록은 `blocks.retrieve`를 쓴다.
  2. `302` redirect로 보낸다. 헤더는 `Cache-Control: public, max-age=1800, s-maxage=1800`로, 1시간보다 짧게 잡는다.
  3. 대상이 `external`이면 그 URL로 그대로 redirect한다.
- 입력 검증: `page`와 `block`은 UUID 형식만 받는다. 그 page/block이 **Public 글에 속하는지 확인**해서 비공개 글의 이미지가 새지 않게 한다(목록 캐시로 판정).
- **본문 이미지를 block id에 연결하는 방법 (결정: A, Phase 2에서 확인):** retrieve-markdown 응답에서 이미지가 `![alt](signed-url)`로만 오는지, block id 정보도 같이 오는지는 문서에 없다. **Phase 2에서 실제 응답을 fixture로 저장해서 확인한 뒤** 아래 중 하나를 고른다.
  - A. 응답에 block id가 있으면 그것으로 프록시 URL을 만든다.
  - B. 없으면 `blocks.children.list`를 재귀로 돌며 image 블록을 모으고, **쿼리스트링을 뺀 S3 경로 → block id** 매핑을 만들어 마크다운의 URL을 바꾼다. S3 경로는 다시 받아도 변하지 않고 서명 쿼리만 바뀐다고 가정한다. 이 가정도 확인한다.
  - C. 위 둘이 복잡하면 대안: 재검증할 때 이미지를 Vercel Blob에 복사하고, 파일 경로 해시를 key로 영구 URL을 만든다.
- `next/image`는 쓰지 않거나 `unoptimized`로 둔다. signed URL은 매번 바뀌어서 최적화 캐시가 맞지 않는다. 일반 `<img loading="lazy" decoding="async">`를 쓴다.

---

## 5. 데이터 레이어 (`src/lib/notion/`)

### 5.1 타입

```ts
export type PostMeta = {
  id: string; // Notion page id
  slug: string; // String(unique_id.number), 예: "12"
  title: string;
  date: string; // ISO yyyy-mm-dd
  category: string;
  summary: string;
  tags: string[];
  type: "Post" | "Page";
  thumbnail: string | null; // 프록시 URL 또는 external URL
};

export type PostDetail = PostMeta & {
  markdown: string; // 이미지 URL을 프록시 URL로 바꾼 뒤의 마크다운
  toc: { id: string; text: string; depth: 2 | 3 }[];
};
```

### 5.2 함수

| 함수                       | 설명                                                                                  | 캐시 태그                |
| -------------------------- | ------------------------------------------------------------------------------------- | ------------------------ |
| `getAllPosts()`            | Public 글 전체(Post와 Page). 내부용                                                   | `posts`                  |
| `getPosts()`               | `type=Post`만, 날짜 내림차순                                                          | `posts`                  |
| `getPostBySlug(slug)`      | slug(ID 번호)로 찾은 메타 + 마크다운 + 목차. 숫자가 아니거나, 없거나, 비공개면 `null` | `posts`, `post:{pageId}` |
| `getCategories()`          | `{ name, count }[]`. "전체" 포함                                                      | `posts`                  |
| `getAdjacentPosts(id)`     | 이전 글과 다음 글                                                                     | `posts`                  |
| `getRelatedPosts(id, n=3)` | 같은 카테고리 글                                                                      | `posts`                  |

- 캐시 키와 태그는 **page id 기준**으로 정한다. 그래야 웹훅에서 slug를 찾지 않고 page id만으로 무효화할 수 있다.
- `mapper.ts`: Notion 페이지 객체를 `PostMeta`로 바꾼다. 속성이 없거나 타입이 틀리면 기본값을 쓰고 경고 로그를 남긴다.
- `markdown.ts`: 이미지 URL 치환, `<unknown>` 정리, 헤딩에서 목차 추출.

### 5.3 Notion-flavored Markdown 렌더링 (`src/components/post/Markdown.tsx`)

- `react-markdown`과 `remark-gfm`을 쓴다.
  - Notion 확장 태그(callout, toggle, columns, 색상 표시, mention 등)는 `rehype-raw`로 HTML 노드로 파싱하고, `components` prop으로 React 컴포넌트에 연결한다.
- **정확한 태그 목록과 속성은 Notion-flavored Markdown 문서와 Phase 2의 실제 fixture를 기준으로** 정한다. 최소한 처리할 블록:
  - 문단, h1~h3, 목록, 체크리스트, 인용, 구분선, 표
  - 코드(shiki), 인라인 코드, 링크, 이미지(캡션 포함)
  - callout, toggle(`<details>`), columns
  - `<unknown>`: 링크 카드로 보여주거나 무시한다
- 모르는 태그는 children만 렌더링하고, 개발 모드에서는 경고를 남긴다.
- 본문 h1은 h2로 낮춘다. 페이지 H1은 글 제목 하나만 둔다.
- 보안: `rehype-raw`를 쓰므로 `rehype-sanitize`로 허용 목록을 둔다. 확장 태그와 그 속성만 허용한다.

---

## 6. 갱신 전략 (10분 안에 반영)

```
노션에서 글 작성/수정
  ├─ ① 시간 기반 ISR: 데이터 캐시와 페이지 revalidate = 600초      (기본 보장)
  ├─ ② Notion 웹훅 → POST /api/webhooks/notion
  │     서명 검증 → revalidateTag('posts') + revalidateTag(`post:${pageId}`)
  │     → 약 1~2분 안에 반영 (Notion이 이벤트를 묶어서 보내 주므로)
  └─ ③ GitHub Actions cron */10 → POST /api/revalidate (Bearer 토큰)
        → revalidateTag('posts') 후 / 를 GET해서 캐시를 미리 채움   (웹훅이 실패했을 때 대비)
```

- **페이지 설정:**
  - `/`와 `/[slug]` 모두 600초 재검증.
  - `/[slug]`는 `generateStaticParams`로 기존 글을 미리 만들고, 새 slug는 첫 요청 때 만들어 ISR 캐시에 저장한다(Cache Components에서는 `dynamicParams` 설정 없이 기본 동작). 재배포는 필요 없다. 자세한 내용은 Phase 5 결정 참고.
  - slug는 Notion ID 번호라서 바뀌지 않는다. 리다이렉트 처리는 필요 없다.
- **`/api/revalidate`:**
  - `Authorization: Bearer ${REVALIDATE_SECRET}`를 확인한다.
  - body가 `{ tags?: string[] }`이면 그 태그를, 없으면 `posts`를 무효화한다.
  - 응답은 `{ revalidated: true, now }`.
- **`/api/webhooks/notion`:**
  - **구독을 처음 등록할 때** Notion이 `verification_token`을 POST로 보낸다. 이 값을 로그로 확인해서 Notion 포털에 입력하고, 같은 값을 `NOTION_WEBHOOK_SECRET` 환경변수에 저장한다.
  - 이후 모든 요청은 `X-Notion-Signature`를 검증한다. raw body를 `NOTION_WEBHOOK_SECRET`로 HMAC-SHA256한 값이며, 비교는 timing-safe로 한다.
  - 처리할 이벤트: 페이지 생성, 속성 변경, 내용 변경, 삭제/복구, data source 스키마 변경.
    - **정확한 이벤트 이름은 웹훅 이벤트 문서에서 확인한다.** 확인된 이름은 `page.content_updated`, `data_source.schema_updated`.
  - 이벤트의 entity가 우리 data source 소속이 아니면 무시한다.
  - 웹훅은 공개 HTTPS 엔드포인트가 필요하다. 로컬에서는 테스트할 수 없으므로 배포한 뒤 등록한다.
- **`.github/workflows/revalidate.yml`:**
  - `schedule: cron '*/10 * * * *'`와 `workflow_dispatch`.
  - `curl -fsS -X POST -H "Authorization: Bearer $SECRET" $SITE_URL/api/revalidate`
  - GitHub cron은 몇 분 늦게 돌 수 있다. ①이 받쳐 주므로 문제없다.

---

## 7. 디렉터리 구조

```
.
├─ docs/
│  ├─ DESIGN.md                 # 이 문서
│  └─ design/Main.dc.html, Post.dc.html
├─ .github/workflows/revalidate.yml
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx             # 폰트, ThemeProvider, Header, Footer, 기본 metadata
│  │  ├─ page.tsx               # 목록 (서버: getPosts/getCategories → <PostListView/>)
│  │  ├─ [slug]/page.tsx        # 상세 + generateMetadata + generateStaticParams
│  │  ├─ [slug]/opengraph-image.tsx  # next/og로 제목 카드 생성
│  │  ├─ not-found.tsx
│  │  ├─ sitemap.ts  robots.ts
│  │  ├─ feed.xml/route.ts      # RSS
│  │  └─ api/
│  │     ├─ revalidate/route.ts
│  │     ├─ webhooks/notion/route.ts
│  │     └─ notion-image/route.ts
│  ├─ components/
│  │  ├─ layout/   Header.tsx Footer.tsx ThemeToggle.tsx
│  │  ├─ list/     PostListView.tsx(client) ProfileCard.tsx CategoryNav.tsx SearchInput.tsx PostCard.tsx Pagination.tsx EmptyState.tsx
│  │  └─ post/     PostHeader.tsx Markdown.tsx CodeBlock.tsx Callout.tsx Toc.tsx(client) RelatedPosts.tsx PrevNextNav.tsx Comments.tsx(client)
│  ├─ lib/
│  │  ├─ notion/   client.ts props.ts mapper.ts posts.ts markdown.ts image.ts
│  │  ├─ date.ts                # YYYY.MM.DD 형식
│  │  └─ cache.ts               # 캐시 래퍼, 태그 상수
│  ├─ styles/globals.css        # 토큰, Tailwind, 본문 타이포그래피(.prose-post)
│  └─ site.config.ts
├─ tests/                        # vitest: mapper, markdown, toc, image 치환
│  └─ fixtures/                  # 실제 Notion 응답 (민감정보 제거)
└─ .env.example
```

### `site.config.ts`

```ts
export const siteConfig = {
  title: "[블로그 이름]",
  description: "[블로그 설명]",
  url: "https://[도메인]",
  author: {
    name: "[이름]",
    role: "Backend Developer",
    bio: "Java와 Spring으로 서비스를 만들며 배운 것을 기록합니다.",
    avatar: "/avatar.png",
  },
  links: { github: "https://github.com/[id]", email: "mailto:[email]" },
  pageSize: 6,
  revalidateSeconds: 600,
  giscus: { repo: "", repoId: "", category: "", categoryId: "" }, // NEXT_PUBLIC_ 환경변수로 채움
} as const;
```

대괄호 값은 사용자에게 받아서 채운다. 임의로 지어내지 않는다.

### `.env.example`

```
NOTION_TOKEN=
NOTION_DATA_SOURCE_ID=
NOTION_WEBHOOK_SECRET=
REVALIDATE_SECRET=
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_GISCUS_REPO=
NEXT_PUBLIC_GISCUS_REPO_ID=
NEXT_PUBLIC_GISCUS_CATEGORY=
NEXT_PUBLIC_GISCUS_CATEGORY_ID=
```

---

## 8. SEO와 기타

- `generateMetadata`: title은 `{글 제목} | {블로그 이름}`, description은 summary, OG/Twitter 카드.
- OG 이미지: `opengraph-image.tsx`에서 블로그 이름, 카테고리, 제목으로 1200×630 카드를 만든다. 디자인 토큰을 쓰고, 한글 폰트를 로드해야 한다.
- `sitemap.ts`: `/`와 모든 Public 글(Post와 Page). `lastModified`는 Notion의 `last_edited_time`.
- RSS `/feed.xml`: 최근 20개.
- 404: 디자인 톤에 맞춘 간단한 페이지와 홈 링크.

---

## 9. 개발 단계

각 Phase가 끝나면 `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`가 통과해야 한다. 완료한 항목은 체크한다.

### Phase 0. 프로젝트 세팅

- [x] `git init`, `.gitignore`(.env*, .next 등)
- [x] `pnpm create next-app@latest` (TS, App Router, ESLint, Tailwind, `src/`, import alias `@/*`)
- [x] Prettier, `typecheck` 스크립트(`tsc --noEmit`), Vitest
- [x] 설치한 Next.js 버전의 캐시 API를 확인하고 `lib/cache.ts`의 방식을 정해서 이 문서 1장 비고에 적는다
- [x] `.env.example`, `site.config.ts`
- **완료 기준:** 기본 페이지가 `pnpm dev`로 뜨고 build가 통과한다.

### Phase 1. 디자인 토큰과 레이아웃

- [x] `globals.css`에 3.1 변수를 넣고 Tailwind `@theme`에 연결
- [x] `next/font`(Noto Sans KR, JetBrains Mono), `next-themes`
- [x] Header(테마 토글 포함), Footer, 컨테이너
- **완료 기준:** 라이트/다크 전환이 되고 새로고침해도 깜빡이지 않는다. 모바일 폭에서 헤더가 깨지지 않는다.

### Phase 2. Notion 데이터 레이어 (먼저 사용자에게 2.1 준비를 요청)

- [x] `client.ts`: 2026-12-01 버전, 동시 실행 제한, 429/529 재시도
- [x] `dataSources.retrieve`로 속성 ID를 매핑하고 `filter_properties`를 적용
- [x] `getAllPosts`/`getPosts`/`getCategories` + `mapper.ts` + 단위 테스트 (`unique_id.number`가 slug로 바뀌는지, prefix가 있어도 숫자만 쓰는지 포함)
- [x] 샘플 글 하나의 `retrieveMarkdown` 응답을 `tests/fixtures/`에 저장한다. 이미지, 코드, 콜아웃, 토글, 표, 북마크가 들어간 글로 준비한다
- [x] fixture를 보고 **4장의 이미지 연결 방식(A/B/C)을 결정**해서 이 문서에 적는다 → **결정: A.** `<image source>`의 `#notion_record=block.{id}.` 에서 block id를 꺼내 `/api/notion-image?block={id}`로 치환한다(`proxyUploadedImages`). 프록시 라우트는 Phase 3
- [x] `getPostBySlug` + `markdown.ts`(h1 낮추기, 목차, 업로드 이미지 프록시 치환) + 테스트
- **완료 기준:** 스크립트나 테스트로 실제 DB의 글 목록과 본문 마크다운을 받아올 수 있다.

### Phase 3. 이미지 프록시

- [x] `/api/notion-image`: UUID 검증, Public 소속 확인, 302와 Cache-Control
- [x] 썸네일, 커버, 본문 이미지를 모두 프록시 URL로 바꾸기 (mapper와 `proxyUploadedImages`는 Phase 2에서 완료)
- 구현 메모: 로직은 `lib/notion/image.ts`, 라우트는 `app/api/notion-image/route.ts`. `page`/`block` 중 정확히 하나만 받는다(아니면 400). 블록은 `parent`를 최대 10단계 따라 올라가 소속 페이지를 찾고(토글, 콜아웃, 컬럼 중첩 대응) Public 목록(`getAllPosts`)에 있어야 한다. 아니면 404. 페이지 속성은 2026-12-01 규칙대로 `filter_properties`에 thumbnail 속성 ID를 넣어 읽는다. 대상 URL은 http(s)만 허용한다.
- 로컬 확인: 실제 DB 글의 cover(external)와 본문 업로드 이미지(block)는 302로 새 URL을 받았고, 잘못된 id는 400, 없는 id는 404였다. 샘플 글은 thumbnail 속성이 비어 있어 cover를 쓴다.
- **완료 기준:** HTML 소스에 `X-Amz-` 서명 URL이 하나도 없다. 이미지가 잘 나온다.

### Phase 4. 목록 페이지

- [x] ProfileCard, CategoryNav, SearchInput, PostCard, Pagination, EmptyState
- [x] `PostListView`: URL 쿼리로 상태 관리(category/q/page), 6개씩
- [x] 목록 v3(2026-12-08): 3단 레이아웃, 보라 강조색, `Calendar`(`?date=` 필터), `RecentPosts`, NEW 배지, `WidgetTitle`
- **완료 기준:** 디자인 `Main.dc.html`과 시각적으로 일치한다(라이트/다크). 필터, 검색, 페이지 이동이 URL과 맞물려 동작하고 뒤로가기도 된다.
- 구현 메모: 순수 로직은 `lib/list.ts`(쿼리 파싱/생성, `filterList`, `countByDate`, `paginate`)와 `lib/calendar.ts`(달력 칸, 달 이동, `isRecent`)이고 테스트는 `tests/list.test.ts`, `tests/calendar.test.ts`. 강조색 변경은 `globals.css` 토큰, OG 이미지(`lib/og.tsx`), `Post.dc.html` 기본값에도 반영했다.

### Phase 5. 상세 페이지

- [x] PostHeader, 대표 이미지, Markdown 렌더러(5.3), shiki 코드 블록
- [x] Toc(scroll spy), RelatedPosts, PrevNextNav, Comments(giscus, 테마 연동)
- [x] `generateStaticParams`, `dynamicParams`, `notFound()`
- **완료 기준:** fixture 글의 모든 블록이 깨지지 않고 디자인 `Post.dc.html`의 타이포그래피와 맞는다. 없는 slug는 404가 된다.

**Phase 5 결정과 구현 메모**

- **ISR 방식 ("ISR with Cache Components" 가이드 기준):**
  - `generateStaticParams`는 `getAllPosts()`의 모든 Public 글(Post와 Page)을 돌려준다. 빈 배열은 빌드 에러라서 글이 하나도 없으면 `__placeholder__`를 넣고 페이지에서 `notFound()`로 처리한다.
  - `dynamicParams`는 Cache Components에서 쓸 수 없다(route segment config). 목록에 없는 slug는 첫 요청 때 렌더링해서 ISR 캐시에 저장된다. 재배포는 필요 없다.
  - **`partialPrefetching`을 끈다.** 켜면 새 slug의 첫 요청이 App Shell(200)로 나가서, 없는 slug(`/9999`, `/abc`)도 첫 요청은 404 상태 코드가 아니었다(두 번째부터 404). 끄고 `params`를 `<Suspense>` 밖에서 `await`하면(가이드의 `fallback: 'blocking'`에 해당) 첫 요청도 404다. 로컬 `pnpm start`에서 `/9999`, `/abc`가 첫 요청부터 404, 있는 글은 200임을 확인했다.
  - 데이터는 Phase 2의 `'use cache'` + `cacheLife("blog")`(600초)가 갱신을 맡는다.
- **Markdown 렌더링 (`Markdown.tsx`, `MarkdownAsync`):** remark-gfm, `remark-rehype(allowDangerousHtml)`, rehype-raw, rehype-sanitize(허용 목록: callout/toggle/columns/column/bookmark/unknown/span과 기본 HTML), rehype-slug(sanitize 뒤에 실행해서 id에 prefix가 안 붙는다), @shikijs/rehype(github-dark, 모르는 언어는 text) 순서다. 렌더 결과는 `'use cache'`로 캐시한다(없으면 shiki의 비동기 로딩 때문에 빌드가 "uncached data outside Suspense"로 실패한다).
  - HTML 파서가 `<bookmark ... />` 같은 자기닫힘을 열린 태그로 읽어 뒤 내용을 삼키고, 문단에 붙은 `</toggle>`을 무시하는 문제가 있어서 `normalizeNotionTags`(`markdown.ts`)가 렌더 전에 정리한다. 자기닫힘 태그는 명시적으로 닫고, `<p />`는 지우고, 프록시 안 된 `<image>`는 `![](…)`로 바꾸고, 닫는 블록 태그 앞에는 빈 줄을 넣는다. 코드 펜스 안은 건드리지 않는다.
  - 모르는 태그는 sanitize가 벗겨내고 자식만 남긴다. 개발 모드에서는 콘솔 경고를 남긴다. callout은 색과 아이콘 값을 쓰지 않고 디자인의 info 아이콘과 accent-soft 배경을 쓴다. bookmark/unknown은 링크 카드(http/https만)로 렌더링한다.
  - 별도 `CodeBlock.tsx`는 만들지 않았다. 코드 블록은 shiki 플러그인과 `.prose-post pre` 스타일(배경은 `--code-bg`로 덮어씀)로 처리한다.
- **`getAdjacentPosts`, `getRelatedPosts`:** `posts.ts`에 추가했고 계산은 `source.ts`의 순수 함수(`adjacentOf`, `relatedOf`)라 테스트한다. `type=Page` 글에는 이전/다음 글과 관련 글을 보여주지 않는다.
- **Comments:** `@giscus/react`. `site.config.ts`의 `giscus`가 `NEXT_PUBLIC_GISCUS_*`를 읽는다. 네 값이 모두 있어야 렌더링하고, 아니면 디자인의 점선 박스 자리에 안내 문구를 보여준다. 테마는 `useTheme().resolvedTheme`.
- **Toc:** `getPostBySlug`가 만든 목차(`extractToc`, github-slugger)와 렌더된 헤딩 id(rehype-slug)가 같은 슬러거라 한글 헤딩도 일치한다. aside는 `lg` 이상에서 sticky.
- `generateMetadata`와 OG는 Phase 7에서 했다.
- **상세 v3 (2026-12-08):** 목차를 IntersectionObserver에서 스크롤 위치 계산으로 바꾸고 읽은 정도, 번호, 세로선, 맨 위로/댓글로 버튼을 넣었다(3.5). 머리 영역에 읽기 시간(`lib/reading.ts`, 테스트 `tests/reading.test.ts`), 이전/다음 글 카드와 댓글·관련 글을 위젯 스타일로 맞췄다. `WidgetTitle`은 `components/common/`으로 옮겨 목록과 같이 쓴다.

### Phase 6. 갱신

- [x] 캐시 래퍼와 태그(`posts`, `post:{id}`) 적용, revalidate 600 (Phase 2에서 `'use cache'` + `cacheLife("blog")` + `cacheTag`로 적용 완료)
- [x] `/api/revalidate` + 테스트
- [x] `/api/webhooks/notion`: 검증 토큰 처리, 서명 검증, 이벤트별 무효화 + 테스트(서명 픽스처)
- [x] `.github/workflows/revalidate.yml`
- **완료 기준:** 로컬 `pnpm build && pnpm start`에서 `/api/revalidate`를 호출하면 노션 수정 사항이 반영된다.

**Phase 6 결정과 구현 메모**

- 순수 로직은 `src/lib/revalidate.ts`(Bearer 확인, tags 검증, 서명, 이벤트별 태그), 라우트는 `app/api/revalidate/route.ts`, `app/api/webhooks/notion/route.ts`. 테스트는 `tests/revalidate.test.ts`(`next/cache`를 mock).
- 무효화는 모두 `revalidateTag(tag, "max")`(stale-while-revalidate). 무효화 직후 첫 요청은 옛 내용을 받고 백그라운드에서 갱신된다. 그래서 워크플로는 `/api/revalidate` 뒤에 `/`를 GET해서 갱신을 시작시킨다.
- `/api/revalidate`: Bearer는 timing-safe 비교, `REVALIDATE_SECRET`이 비어 있으면 항상 401. body가 비어 있으면 `posts`, `tags`는 문자열 배열(1~50개, 각 256자 이하)만 받고 아니면 400. 응답 `{ revalidated: true, tags, now }`.
- 웹훅 서명(Notion 공식 문서): `X-Notion-Signature: sha256=<hex>`, 키는 구독의 `verification_token`(= `NOTION_WEBHOOK_SECRET`), raw body(`request.text()`) 기준 HMAC-SHA256, timing-safe 비교. 서명 헤더 없이 `verification_token`이 든 요청은 구독 등록용 1회성 요청이라 토큰을 `console.log`하고 200을 돌려준다. 서명이 틀리면 401, 시크릿 미설정은 500.
- 이벤트 매핑: `page.created/properties_updated/content_updated/deleted/undeleted/moved/locked/unlocked` → `posts` + `post:{entity.id}`. `data_source.schema_updated/content_updated/deleted/undeleted/moved` → `entity.id`가 `NOTION_DATA_SOURCE_ID`와 같을 때만 `posts`. 그 외 이벤트는 200으로 무시한다. 페이지 이벤트의 `data.parent`가 다른 data source를 가리키면 무시하고, parent 정보가 없거나 판단이 안 되면 안전하게 무효화한다(페이지 이벤트 payload의 parent 필드는 문서에 예시가 없어 실제 수신으로 확인 필요).
- 워크플로는 GitHub Secrets `REVALIDATE_SECRET`, `SITE_URL`을 쓴다. Phase 5 결정(`partialPrefetching` 끔, `generateStaticParams`)과 충돌 없음.

### Phase 7. SEO

- [x] metadata(layout 기본값 + 상세 `generateMetadata`), opengraph-image, sitemap, robots, RSS, 404

**Phase 7 결정과 구현 메모**

- **사이트 URL (`src/lib/site.ts`):** `getSiteUrl()`은 `NEXT_PUBLIC_SITE_URL`, 다음 `siteConfig.url` 순으로 http(s) origin을 읽는다. `[대괄호]`가 있거나 파싱이 안 되면 `http://localhost:3000`으로 폴백한다(도메인을 지어내지 않는다). 배포 전에 둘 중 하나를 꼭 채워야 canonical, OG, sitemap, RSS가 실제 도메인을 가리킨다.
- **metadata:** layout에 `metadataBase`, `title.template`(`%s | 블로그 이름`), description, canonical, RSS alternate, OG/Twitter 기본값. 상세 `generateMetadata`는 캐시된 `getAllPosts()`에서 메타만 찾아(본문은 받지 않음) title, summary(description), tags(keywords), canonical, OG(Post는 `article`: published/modified/section/tags)를 만든다. 없는 slug는 `{}`를 돌려주고 페이지가 `notFound()`로 처리한다(Phase 5 동작 유지, 로컬에서 `/9999`, `/abc` 첫 요청부터 404 확인). route segment config는 쓰지 않았다.
- **OG 이미지:** `src/lib/og.tsx`의 `renderOgImage`를 `app/opengraph-image.tsx`, `app/[slug]/opengraph-image.tsx`와 같은 내용의 `twitter-image.tsx`가 쓴다(1200×630, 블로그 이름/카테고리/제목, 디자인 토큰 색). 한글 폰트는 Google Fonts에서 **그 카드에 쓰이는 글자만** 담은 Noto Sans KR 서브셋을 받아 `'use cache'`(`cacheLife("days")`)로 캐시한다. 폰트를 못 받으면 기본 폰트로 그린다(빌드는 깨지지 않지만 한글이 깨진다). 썸네일은 넣지 않는다(만료되는 Notion URL 노출 방지). `/[slug]/opengraph-image`는 요청 시 생성(ƒ)된다.
- **sitemap:** `'use cache'` + `cacheLife("blog")` + `cacheTag("posts")`. `/`와 모든 Public 글(Post, Page), `lastModified`는 `last_edited_time`. 웹훅/`/api/revalidate`의 `posts` 무효화에 같이 갱신된다.
- **robots:** 전체 허용, `/api/` 금지, sitemap 링크.
- **RSS:** 경로는 설계대로 `/feed.xml`(`app/feed.xml/route.ts`, `/rss.xml` 아님). 최근 20개 Post, RSS 2.0, 제목/링크/날짜/카테고리/요약만 담는다(이미지 없음). 순수 빌더는 `src/lib/feed.ts`, 테스트는 `tests/seo.test.ts`.
- **404:** `app/not-found.tsx`(Container, accent 홈 링크 버튼). Next.js가 `noindex`를 자동 삽입한다.

### Phase 8. 배포와 검증 (사용자와 함께)

- [ ] `site.config.ts`의 남은 `[대괄호]` 값(블로그 설명, 도메인 `url`)을 실제 값으로 교체 (배포 도메인 확정 후, `NEXT_PUBLIC_SITE_URL`도 함께). 블로그 이름(LaohLog), 이름(laoh), GitHub, Email은 입력 완료
- [x] 아바타: `public/avatar.svg` 캐릭터를 직접 그려 ProfileCard에 연결
- [ ] Vercel 프로젝트 생성, 환경변수 등록, 도메인 연결
- [ ] Notion 웹훅 구독 등록(배포 URL `/api/webhooks/notion`), 검증 토큰 처리
- [ ] GitHub Secrets(`REVALIDATE_SECRET`, `SITE_URL`) 등록
- [ ] **E2E 확인:** 노션에 새 글을 Public으로 올렸을 때 목록과 상세에 몇 분 만에 반영되는지 시간을 잰다. 웹훅은 약 2분, 웹훅을 껐을 때 최대 10분이 목표다. 글 수정과 Private 전환(숨김)도 확인한다.
- [ ] 1시간 넘게 접속하지 않은 뒤에도 이미지가 깨지지 않는지 확인한다.

---

## 10. 하지 않는 것 (범위 밖)

- 비공식 Notion API(`notion-client`, `react-notion-x`), Notion 페이지 웹 공개
- 태그 페이지, 시리즈, 조회수, 다국어
- 서버 측 전문 검색(본문 검색). 검색은 title, summary, tags만
- 사람이 직접 쓰는 slug(문자 URL). URL은 Notion ID 번호로만 만든다
