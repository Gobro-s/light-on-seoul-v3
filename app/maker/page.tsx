import { Suspense } from "react";
import { AuthLoading, RoleHome } from "@/features/auth";

// 굿즈 작가 첫 화면. 로그인과 역할 확인은 proxy.ts가 한다.
export default function Page() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <RoleHome title="굿즈 작가" next="굿즈 공모와 굿즈 제출은 6단계에서 만듭니다." />
    </Suspense>
  );
}
