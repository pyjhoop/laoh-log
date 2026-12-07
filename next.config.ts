import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // partialPrefetching은 쓰지 않는다. 켜면 새 slug의 첫 요청이 App Shell(200)로 나가고 없는 slug도 첫 요청은 404가 아니다. (docs/DESIGN.md 6장)
  // 블로그 데이터 캐시 프로필. 600초(10분)마다 백그라운드 재검증한다. (docs/DESIGN.md 6장)
  cacheLife: {
    blog: {
      stale: 300,
      revalidate: 600,
      expire: 86400,
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
