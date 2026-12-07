import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
