import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getQrView } from "@/features/citizen-app/api/qr";
import { WorkScreen } from "@/features/citizen-app/WorkScreen";
import { SurfaceLoading, SurfaceScreen } from "@/features/coupon";

// QR로 들어오는 방문객 화면. 로그인 없음. 조립만 한다.
// 숫자 = 팀 DB의 장비(면) 번호(예: /s/1), w로 시작 = 본선 시연 작품 번호(예: /s/w002)
export default function SurfacePage({ params }: PageProps<"/s/[id]">) {
  return (
    <Suspense fallback={<SurfaceLoading />}>
      <Qr id={params.then(p => p.id)} />
    </Suspense>
  );
}

async function Qr({ id }: { id: Promise<string> }) {
  const v = await id;
  if (/^\d+$/.test(v)) return <SurfaceScreen id={Promise.resolve(v)} />;
  const view = await getQrView(v);
  if (!view) notFound();
  return <WorkScreen view={view} />;
}
