import { Suspense } from "react";
import { AuthLoading, RoleHome } from "@/features/auth";

// 전시 작가 첫 화면. 로그인과 역할 확인은 proxy.ts가 한다.
export default function Page() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <RoleHome title="전시 작가" next="공모 보기와 지원서 제출은 3단계에서 만듭니다." />
    </Suspense>
  );
}
