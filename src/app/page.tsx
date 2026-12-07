import { Container } from "@/components/layout/Container";

// Phase 4에서 목록 페이지로 교체한다.
export default function Home() {
  return (
    <Container className="py-10">
      <h1 className="text-[32px] font-extrabold">전체 글</h1>
      <p className="text-muted mt-2 text-[15px]">목록은 Phase 4에서 만든다.</p>
    </Container>
  );
}
