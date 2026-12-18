"use client";

import Image from "next/image";
import Link from "next/link";
import { artistById, goods, quarter, won } from "@/entities/bonseon/data";
import { Button, Icon } from "@/shared/ui";
import { ShopPage, type ShopCtx } from "./ShopPage";
import { keys, setStored, useStored } from "./store";
import s from "./shop.module.css";

export function Stock() {
  return (
    <ShopPage title="뽑기 재고" tab="뽑기" back>
      {(ctx) => <StockBody {...ctx} />}
    </ShopPage>
  );
}

function StockBody({ shop, given, stock }: ShopCtx) {
  const requested = useStored(keys.restock(shop.id));
  // 이번 분기 들어온 수 = 시연 시작 때 남은 재고 + 그때까지 지급한 수
  const inbound = shop.gachaStock + shop.givenThisQuarter;
  const when = requested && new Date(requested).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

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
        <Button size="large" full disabled={!!requested} onClick={() => setStored(keys.restock(shop.id), new Date().toISOString())}>
          {requested ? "재고를 요청했습니다" : "재고 요청"}
        </Button>
        {requested && <p className={s.source}>시연에서는 요청을 이 기기에만 기록합니다.</p>}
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
