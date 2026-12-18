import { Suspense } from "react";
import { SurfaceLoading, SurfaceScreen } from "@/features/coupon";

// QR로 들어오는 방문객 화면. 로그인 없음. 조립만 한다.
export default function SurfacePage({ params }: PageProps<"/s/[id]">) {
  return (
    <Suspense fallback={<SurfaceLoading />}>
      <SurfaceScreen id={params.then(p => p.id)} />
    </Suspense>
  );
}
