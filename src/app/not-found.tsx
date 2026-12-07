import Link from "next/link";
import { Container } from "@/components/layout/Container";

export default function NotFound() {
  return (
    <Container className="flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-accent-text text-[15px] font-bold">404</p>
      <h1 className="text-text text-[32px] leading-[1.35] font-extrabold tracking-[-0.025em]">
        페이지를 찾을 수 없습니다
      </h1>
      <p className="text-text-3 text-[15px] leading-[1.65]">
        주소가 잘못되었거나 글이 비공개로 바뀌었을 수 있습니다.
      </p>
      <Link
        href="/"
        className="bg-accent text-on-accent mt-2 inline-flex min-h-11 items-center rounded-[10px] px-5 text-[15px] font-bold"
      >
        홈으로 가기
      </Link>
    </Container>
  );
}
