"use client";

import Link from "next/link";
import { useState } from "react";
import { artistById, goods, won, works } from "@/entities/bonseon/data";
import { Chip, Dropdown, useInfinite } from "@/shared/ui";
import { CitizenPage, Thumb } from "./parts";
import { WorkList } from "./WorkList";
import s from "./s.module.css";

/** 작품 탭: 바닥 작품 314점 */
export function WorksScreen() {
  return (
    <CitizenPage title="작품" tab="작품">
      <WorkList />
    </CitizenPage>
  );
}

/** 구매 탭: 굿즈 작가 상품(온라인 일반 판매)과 판매 중인 작품 */
export function MarketScreen() {
  const [kind, setKind] = useState<"goods" | "work">("goods");
  const [order, setOrder] = useState("추천순");

  function sorted<T extends { price: number }>(items: readonly T[]) {
    if (order === "추천순") return items;
    return [...items].sort((a, b) => order === "낮은 가격순" ? a.price - b.price : b.price - a.price);
  }

  const goodsList = sorted(goods);
  const [shownGoods, moreGoods] = useInfinite(goodsList.length, 6, order, "card");

  return (
    <CitizenPage title="구매" tab="구매">
      <div className={s.marketTools}>
        <div className={s.chips} role="group" aria-label="상품 종류">
          <Chip selected={kind === "goods"} onClick={() => setKind("goods")}>
            굿즈 {goods.length}종
          </Chip>
          <Chip selected={kind === "work"} onClick={() => setKind("work")}>
            작품
          </Chip>
        </div>
        <Dropdown aria-label="상품 정렬" options={["추천순", "낮은 가격순", "높은 가격순"]} value={order} onChange={(e) => setOrder(e.target.value)} />
      </div>
      {kind === "goods" ? (
        <>
          <p className={`${s.notice} ${s.lines}`}>{"골목 테마로 만든 굿즈 작가 상품을 온라인으로 팝니다.\n참여 가게에서 일정 금액 이상 사면 뽑기로도 받을 수 있습니다."}</p>
          <ul className={s.goodsGrid}>
            {goodsList.slice(0, shownGoods).map((g) => (
              <li key={g.id}>
                <Link href={`/s/market/${g.id}`} className={s.goodsCard}>
                  <Thumb src={g.image} alt="" />
                  <b>{g.name}</b>
                  <span>{artistById(g.artistId)?.name} · {g.type}</span>
                  <strong>{won(g.price)}</strong>
                </Link>
              </li>
            ))}
          </ul>
          {moreGoods}
        </>
      ) : (
        <WorkList items={sorted(works)} saleOnly />
      )}
    </CitizenPage>
  );
}
