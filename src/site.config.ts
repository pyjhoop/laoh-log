// [대괄호] 값은 사용자에게 받아서 채운다. 임의로 지어내지 않는다.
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
  // NEXT_PUBLIC_GISCUS_* 환경변수로 채운다.
  giscus: {
    repo: process.env.NEXT_PUBLIC_GISCUS_REPO ?? "",
    repoId: process.env.NEXT_PUBLIC_GISCUS_REPO_ID ?? "",
    category: process.env.NEXT_PUBLIC_GISCUS_CATEGORY ?? "",
    categoryId: process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID ?? "",
  },
} as const;
