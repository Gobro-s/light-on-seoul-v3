import { Suspense } from "react";
import { AuthLoading, RoleHome } from "@/features/auth";

// 가게 첫 화면. 로그인과 역할 확인은 proxy.ts가 한다.
export default function Page() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <RoleHome title="가게" next="지금 열어요와 할인권 확인은 4단계에서 만듭니다." />
    </Suspense>
  );
}
