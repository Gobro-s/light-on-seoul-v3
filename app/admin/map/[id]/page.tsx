import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Button, WebShell } from "@/shared/ui";
import { alleyById, alleys } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/city-common/nav";
import { AlleyDetail } from "@/features/city-alleys/AlleyDetail";

export function generateStaticParams() {
  return alleys.map((a) => ({ id: a.id }));
}

// 주소 값(params)은 Suspense 안에서 읽는다. 그래야 골목 5곳이 같은 미리 불러오기를 함께 쓴다
export default function CityAlley({ params }: PageProps<"/admin/map/[id]">) {
  return (
    <Suspense fallback={<WebShell who={who} nav={cityNav} active="/admin/map" title="테마길">{null}</WebShell>}>
      <Alley params={params} />
    </Suspense>
  );
}

async function Alley({ params }: Pick<PageProps<"/admin/map/[id]">, "params">) {
  const { id } = await params;
  const alley = alleyById(id);
  if (!alley) notFound();
  return (
    <WebShell
      who={who}
      nav={cityNav}
      active="/admin/map"
      title={alley.name}
      actions={<Button mode="neutral" size="small" href="/admin/map">테마길 목록</Button>}
    >
      <AlleyDetail id={id} />
    </WebShell>
  );
}
