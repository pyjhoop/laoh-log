"use client";

import Giscus from "@giscus/react";
import { useTheme } from "next-themes";
import { MessageCircle } from "lucide-react";
import { useSyncExternalStore } from "react";
import { WidgetTitle } from "@/components/common/WidgetTitle";
import { siteConfig } from "@/site.config";

const subscribe = () => () => {};

/** giscus 댓글. 사이트 테마(next-themes)를 따른다. 설정(NEXT_PUBLIC_GISCUS_*)이 비어 있으면 안내만 보여준다. */
export function Comments({ id }: { id: string }) {
  const { resolvedTheme } = useTheme();
  // resolvedTheme은 서버에서 알 수 없으므로 클라이언트에서만 giscus를 그린다.
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const { repo, repoId, category, categoryId } = siteConfig.giscus;
  const configured = Boolean(repo && repoId && category && categoryId);

  return (
    <section
      id={id}
      aria-label="댓글"
      className="bg-surface border-border rounded-card flex scroll-mt-6 flex-col gap-4 border px-6 pt-5 pb-6"
    >
      <WidgetTitle icon={MessageCircle} className="px-0">
        댓글
      </WidgetTitle>
      {!configured ? (
        <div className="border-border-strong text-muted rounded-xl border border-dashed px-6 py-10 text-center text-[15px]">
          댓글 영역 (giscus). NEXT_PUBLIC_GISCUS_* 환경변수를 설정하면 표시됩니다.
        </div>
      ) : (
        mounted && (
          <Giscus
            repo={repo as `${string}/${string}`}
            repoId={repoId}
            category={category}
            categoryId={categoryId}
            mapping="pathname"
            strict="0"
            reactionsEnabled="1"
            emitMetadata="0"
            inputPosition="top"
            theme={resolvedTheme === "dark" ? "dark" : "light"}
            lang="ko"
            loading="lazy"
          />
        )
      )}
    </section>
  );
}
