"use client";

import Link from "next/link";
import { useState } from "react";
import { artistById, goods, won } from "@/entities/bonseon/data";
import { Dialog, Icon, useInfinite } from "@/shared/ui";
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

const ORDERS = ["추천순", "낮은 가격순", "높은 가격순"] as const;

/** 구매 탭: 굿즈 작가 상품(온라인 일반 판매). 작품은 바닥 작품 QR 페이지에서 산다. 정렬은 바텀시트에서 고른다 */
export function MarketScreen() {
  const [order, setOrder] = useState<(typeof ORDERS)[number]>("추천순");
  const [sorting, setSorting] = useState(false);
  const goodsList = order === "추천순" ? goods : [...goods].sort((a, b) => (order === "낮은 가격순" ? a.price - b.price : b.price - a.price));
  const [shownGoods, moreGoods] = useInfinite(goodsList.length, 6, order, "card");

  return (
    <CitizenPage title="구매" tab="구매">
      <div className={s.marketTools}>
        <button type="button" className={s.sortButton} aria-haspopup="dialog" aria-label={`정렬: ${order}`} onClick={() => setSorting(true)}>
          {order} <Icon name="아래" size={20} />
        </button>
      </div>
      <Dialog sheet open={sorting} title="정렬" onClose={() => setSorting(false)}>
        <ul className={s.sortList}>
          {ORDERS.map((o) => (
            <li key={o}>
              <button type="button" aria-pressed={order === o} onClick={() => { setOrder(o); setSorting(false); }}>
                {o}
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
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
    </CitizenPage>
  );
}
