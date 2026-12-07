import { Suspense } from "react";
import { PostListView } from "@/components/list/PostListView";
import { Container } from "@/components/layout/Container";
import { getCategories, getPosts } from "@/lib/notion/posts";
import { siteConfig } from "@/site.config";

// 서버 컴포넌트에서 searchParams를 읽지 않는다(동적 렌더링이 되어 캐시가 깨진다).
// 필터, 검색, 페이지 상태는 PostListView가 useSearchParams로 읽는다.
export default async function Home() {
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);

  return (
    <Container className="flex flex-wrap items-start gap-8 pt-10 pb-16">
      <Suspense fallback={<div className="min-h-[60vh] flex-1" aria-hidden />}>
        <PostListView posts={posts} categories={categories} pageSize={siteConfig.pageSize} />
      </Suspense>
    </Container>
  );
}
