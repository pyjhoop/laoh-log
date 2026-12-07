"use client";

import Giscus from "@giscus/react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { siteConfig } from "@/site.config";

const subscribe = () => () => {};

/** giscus 댓글. 사이트 테마(next-themes)를 따른다. 설정(NEXT_PUBLIC_GISCUS_*)이 비어 있으면 안내만 보여준다. */
export function Comments() {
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
    <section aria-label="댓글" className="min-h-[120px]">
      {!configured ? (
        <div className="bg-surface border-border-strong text-muted rounded-card border border-dashed px-6 py-10 text-center text-[15px]">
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
