"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { artistById, goods, quarter, won } from "@/entities/bonseon/data";
import { sendLive } from "@/shared/demo/live";
import { Button, Icon } from "@/shared/ui";
import { ShopPage, type ShopCtx } from "./ShopPage";
import s from "./shop.module.css";

export function Stock() {
  return (
    <ShopPage title="뽑기 재고" tab="뽑기" back>
      {(ctx) => <StockBody {...ctx} />}
    </ShopPage>
  );
}

function StockBody({ shop, live, setLive, given, stock }: ShopCtx) {
  const [error, setError] = useState("");
  const requested = live?.restocks.find((r) => r.shopId === shop.id)?.at;
  // 이번 분기 들어온 수 = 시연 시작 때 남은 재고 + 그때까지 지급한 수
  const inbound = shop.gachaStock + shop.givenThisQuarter;
  // 서버가 찍은 서울 시각 "YYYY-MM-DD HH:MM" → "12월 18일 21:05"
  const when = requested && `${Number(requested.slice(5, 7))}월 ${Number(requested.slice(8, 10))}일 ${requested.slice(11)}`;

  async function request() {
    setError("");
    try {
      setLive(await sendLive({ type: "restock", shopId: shop.id }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "요청하지 못했습니다.");
    }
  }

  return (
    <>
      <section className={s.hero}>
        <div className={s.heroMain}>
          <span className={s.label}>{shop.name} 남은 재고</span>
          <strong className={s.big}>{stock === null ? "…" : `${stock}개`}</strong>
          <span className={s.muted}>
            이번 분기 들어온 수 {inbound}개 · 지급 {given ?? "…"}회
          </span>
        </div>
      </section>

      <section className={s.section}>
        <h2>들어온 내역</h2>
        <ul className={s.rows}>
          <li className={s.rowWide}>
            <span>{quarter.label}</span>
            <span>서울시 구매분</span>
            <b>{inbound}개</b>
          </li>
          {when && (
            <li className={s.rowWide}>
              <span>{when}</span>
              <span>재고 요청</span>
              <b>서울시 확인 전</b>
            </li>
          )}
        </ul>
        <p className={s.muted}>굿즈는 서울시가 굿즈 작가에게 사서 넣어 주므로 가게가 내는 돈은 없습니다.</p>
      </section>

      <section className={s.section}>
        <Button size="large" full disabled={!live || !!requested} onClick={request}>
          {requested ? "재고를 요청했습니다" : "재고 요청"}
        </Button>
        {error && <p className={s.error} role="status">{error}</p>}
        {requested && <p className={s.source}>요청은 운영사 뽑기 화면에 바로 뜹니다.</p>}
      </section>

      <section className={s.section}>
        <div className={s.sectionHead}>
          <h2>뽑기에 드는 굿즈</h2>
          <span className={s.muted}>{goods.length}종</span>
        </div>
        <ul className={s.list}>
          {goods.map((g) => (
            <li key={g.id}>
              <Link href={`/citizen/market/${g.id}`} className={s.item}>
                <span className={s.thumb}>
                  <Image src={g.image} alt="" fill sizes="56px" />
                </span>
                <span className={s.pickText}>
                  <strong>{g.name}</strong>
                  <span>
                    {artistById(g.artistId)?.name} · {g.type} · 온라인 {won(g.price)}
                  </span>
                </span>
                <Icon name="다음" />
              </Link>
            </li>
          ))}
        </ul>
        <p className={s.source}>누르면 시민 화면의 상품 페이지가 열립니다.</p>
      </section>
    </>
  );
}
