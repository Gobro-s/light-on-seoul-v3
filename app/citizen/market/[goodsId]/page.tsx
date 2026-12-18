import { notFound } from "next/navigation";
import { goods, goodsById } from "@/entities/bonseon/data";
import { GoodsScreen } from "@/features/citizen-app/GoodsScreen";

/** 다른 화면(작가·운영사)이 링크하는 주소라 처음 여는 경우가 많음 */
export const instant = false;

export function generateStaticParams() {
  return goods.map((g) => ({ goodsId: g.id }));
}

export default async function Page({ params }: PageProps<"/citizen/market/[goodsId]">) {
  const { goodsId } = await params;
  if (!goodsById(goodsId)) notFound();
  return <GoodsScreen goodsId={goodsId} />;
}
