import { notFound } from "next/navigation";
import { Header, Page } from "@/shared/ui";
import { getSurfaceView } from "../api/surface";
import { ArtworkCard } from "./ArtworkCard";
import { ShopCoupons } from "./ShopCoupons";
import { VisitBeacon } from "./VisitBeacon";

/** QR 면 화면 전체. 주소의 면 번호와 쿠키를 읽으므로 페이지에서 Suspense로 감싼다. */
export async function SurfaceScreen({ id }: { id: Promise<string> }) {
  const view = await getSurfaceView(Number(await id));
  if (!view) notFound();
  return (
    <Page header={<Header title={view.surface.alley} />}>
      <VisitBeacon surfaceId={view.surface.id} />
      <ArtworkCard surface={view.surface} />
      <ShopCoupons surfaceId={view.surface.id} shops={view.shops} />
    </Page>
  );
}

/** 불러오는 동안 보이는 틀. */
export function SurfaceLoading() {
  return (
    <Page header={<Header title="Light On Seoul" />}>
      <p>작품을 불러오고 있습니다.</p>
    </Page>
  );
}
