import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Button, WebShell } from "@/shared/ui";
import { artistById, artists } from "@/entities/bonseon/data";
import { cityNav, who } from "@/features/admin/common/nav";
import { Certificate, PrintButton } from "@/features/admin/exhibits/Certificate";

export function generateStaticParams() {
  return artists.filter((a) => a.kind === "exhibit").map((a) => ({ artistId: a.id }));
}

// 주소 값(params)은 Suspense 안에서 읽는다. 그래야 확인서 314장이 같은 미리 불러오기를 함께 쓴다
export default function CityCertificate({ params }: PageProps<"/admin/exhibits/[artistId]">) {
  return (
    <Suspense fallback={<WebShell who={who} nav={cityNav} active="/admin/exhibits" title="전시 확인서">{null}</WebShell>}>
      <Sheet params={params} />
    </Suspense>
  );
}

async function Sheet({ params }: Pick<PageProps<"/admin/exhibits/[artistId]">, "params">) {
  const { artistId } = await params;
  const artist = artistById(artistId);
  if (artist?.kind !== "exhibit") notFound();
  return (
    <WebShell
      who={who}
      nav={cityNav}
      active="/admin/exhibits"
      title={`${artist.name} 전시 확인서`}
      actions={
        <>
          <Button mode="neutral" size="small" href="/admin/exhibits">목록</Button>
          <PrintButton />
        </>
      }
    >
      <Certificate artistId={artistId} />
    </WebShell>
  );
}
