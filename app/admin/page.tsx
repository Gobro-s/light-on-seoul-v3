import { Suspense } from "react";
import { AuthLoading, RoleHome } from "@/features/auth";

// 관리자 첫 화면. 로그인과 역할 확인은 proxy.ts가 한다.
export default function Page() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <RoleHome title="관리자" next="공모 열기, 심사, 송출, 방문 기록은 3·5단계에서 만듭니다." />
    </Suspense>
  );
}
