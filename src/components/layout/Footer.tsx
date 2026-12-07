import { siteConfig } from "@/site.config";
import { Container } from "./Container";

export async function Footer() {
  // Cache Components에서는 현재 시각을 읽으면 캐시되지 않은 동적 구간이 되므로 캐시 스코프 안에서 읽는다.
  "use cache";
  const year = new Date().getFullYear();

  return (
    <footer className="border-border bg-surface border-t">
      <Container className="text-muted py-7 text-[13px]">
        © {year} {siteConfig.author.name}. Notion으로 작성하고 Next.js로 만들었습니다.
      </Container>
    </footer>
  );
}
