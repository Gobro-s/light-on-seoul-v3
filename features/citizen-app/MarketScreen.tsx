"use client";

import Link from "next/link";
import { useState } from "react";
import { artistById, goods, won } from "@/entities/bonseon/data";
import { Chip } from "@/shared/ui";
import { CitizenPage, Thumb } from "./parts";
import { WorkList } from "./WorkList";
import { goodsImage } from "./images";
import s from "./citizen.module.css";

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
  return (
    <CitizenPage title="구매" tab="구매">
      <div className={s.chips} role="group" aria-label="상품 종류">
        <Chip selected={kind === "goods"} onClick={() => setKind("goods")}>
          굿즈 {goods.length}종
        </Chip>
        <Chip selected={kind === "work"} onClick={() => setKind("work")}>
          작품
        </Chip>
      </div>
      {kind === "goods" ? (
        <>
          <p className={`${s.notice} ${s.lines}`}>{"골목 테마로 만든 굿즈 작가 상품을 온라인으로 팝니다.\n참여 가게에서 일정 금액 이상 사면 뽑기로도 받습니다."}</p>
          <ul className={s.goodsGrid}>
            {goods.map((g) => (
              <li key={g.id}>
                <Link href={`/citizen/market/${g.id}`} className={s.goodsCard}>
                  <Thumb src={goodsImage(g.id)} alt="" />
                  <b>{g.name}</b>
                  <span>{artistById(g.artistId)?.name} · {g.type}</span>
                  <strong>{won(g.price)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <WorkList saleOnly />
      )}
    </CitizenPage>
  );
}
