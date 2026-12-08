import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { Comments } from "@/components/post/Comments";
import { Markdown } from "@/components/post/Markdown";
import { PostHeader } from "@/components/post/PostHeader";
import { PrevNextNav } from "@/components/post/PrevNextNav";
import { RelatedPosts } from "@/components/post/RelatedPosts";
import { Toc } from "@/components/post/Toc";
import { siteConfig } from "@/site.config";
import { getAdjacentPosts, getAllPosts, getPostBySlug, getRelatedPosts } from "@/lib/notion/posts";
import { readingMinutes } from "@/lib/reading";

const ARTICLE_ID = "post-article";
const COMMENTS_ID = "comments";

// 빌드 때 Public 글(Post, Page)을 모두 미리 만든다. 새 글은 첫 요청 때 만들어 ISR 캐시에 저장된다.
// Cache Components에서는 dynamicParams 설정이 없고, 반환값이 비어 있으면 빌드 에러라서 자리표시자를 넣는다.
// (docs/DESIGN.md 6장)
export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  // 본문은 받지 않고 캐시된 목록에서 메타만 찾는다. 없으면 빈 메타(페이지가 notFound 처리).
  const post = /^\d+$/.test(slug) ? (await getAllPosts()).find((p) => p.slug === slug) : undefined;
  if (!post) return {};

  const description = post.summary || undefined;
  const isPost = post.type === "Post";
  return {
    title: post.title,
    description,
    keywords: post.tags.length ? post.tags : undefined,
    alternates: { canonical: `/${post.slug}` },
    openGraph: {
      type: isPost ? "article" : "website",
      locale: "ko_KR",
      siteName: siteConfig.title,
      title: post.title,
      description,
      url: `/${post.slug}`,
      ...(isPost && {
        publishedTime: post.date,
        modifiedTime: post.lastEdited || undefined,
        section: post.category || undefined,
        tags: post.tags.length ? post.tags : undefined,
      }),
    },
    twitter: { card: "summary_large_image", title: post.title, description },
  };
}

export default async function PostPage({ params }: PageProps<"/[slug]">) {
  // params를 Suspense 밖에서 읽는다. 없는 slug가 진짜 404 상태 코드로 응답하게 하기 위해서다.
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const isPost = post.type === "Post";
  const [{ prev, next }, related] = isPost
    ? await Promise.all([getAdjacentPosts(post.id), getRelatedPosts(post.id)])
    : [{ prev: null, next: null }, []];

  return (
    <Container className="flex flex-wrap items-start gap-6 pt-8 pb-16">
      <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-4">
        <Link
          href="/"
          className="text-text-3 hover:text-accent-text inline-flex min-h-11 items-center gap-1.5 self-start px-1 text-[15px] font-medium transition-colors"
        >
          <ChevronLeft size={18} aria-hidden />
          목록으로
        </Link>

        <article
          id={ARTICLE_ID}
          className="bg-surface border-border flex flex-col gap-7 rounded-[20px] border px-[clamp(24px,6vw,72px)] pt-12 pb-14"
        >
          <PostHeader post={post} minutes={readingMinutes(post.markdown)} />
          <Markdown markdown={post.markdown} />
        </article>

        {isPost && <PrevNextNav prev={prev} next={next} />}
        <Comments id={COMMENTS_ID} />
      </div>

      <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-4 lg:sticky lg:top-6 lg:pt-[60px]">
        <Toc items={post.toc} articleId={ARTICLE_ID} commentsId={COMMENTS_ID} />
        {isPost && <RelatedPosts category={post.category} posts={related} />}
      </aside>
    </Container>
  );
}
