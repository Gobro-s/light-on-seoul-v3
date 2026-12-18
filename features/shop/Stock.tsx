"use client";

import { useState } from "react";
import { artistById, goods, quarter, won } from "@/entities/bonseon/data";
import { sendLive } from "@/shared/demo/live";
import { Button, ListRow, look } from "@/shared/ui";
import { ShopPage, type ShopCtx } from "./ShopPage";
import s from "./shop.module.css";

/** 서버가 찍은 서울 시각 "YYYY-MM-DD HH:MM" → "12월 18일 21:05" */
const dateLabel = (at: string) => `${Number(at.slice(5, 7))}월 ${Number(at.slice(8, 10))}일 ${at.slice(11)}`;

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
  const when = requested && dateLabel(requested);

  async function request() {
    setError("");
    try {
      setLive(await sendLive({ type: "restock", shopId: shop.id }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "요청하지 못했습니다.");
    }
  }

  return (
    <div className={look.stack}>
      <div className={`${look.stack} ${s.cols}`}>
        <section className={look.card}>
          <h3 className={look.h3}>{shop.name} 남은 재고</h3>
          <dl className={look.facts}>
            <div><dt>남은 재고</dt><dd>{stock === null ? "…" : `${stock}개`}</dd></div>
            <div><dt>이번 분기 지급</dt><dd>{given ?? "…"}회</dd></div>
          </dl>
          <Button size="large" full disabled={!live || !!requested} onClick={request}>
            {requested ? "재고를 요청했습니다" : "재고 요청"}
          </Button>
          {error && <p className={`${look.notice} ${s.error}`} role="status">{error}</p>}
          {requested && <p className={look.notice}>요청은 운영사 뽑기 화면에 바로 뜹니다.</p>}
        </section>

        <section className={look.card}>
          <h3 className={look.h3}>들어온 내역</h3>
          <ul className={look.rows}>
            <ListRow title={quarter.label} sub="서울시 구매분" end={`${inbound}개`} />
            {live?.refills.filter((r) => r.shopId === shop.id).map((r, i) => (
              <ListRow key={`${r.at}-${i}`} title="서울시 보충" sub={dateLabel(r.at)} end={`${r.amount}개`} />
            ))}
            {when && <ListRow title="재고 요청" sub={when} end="서울시 확인 전" />}
          </ul>
          <p className={look.caption}>굿즈는 서울시가 굿즈 작가에게 사서 넣어 주므로 가게가 내는 돈은 없습니다.</p>
        </section>
      </div>

      <section className={look.card}>
        <div className={look.cardHead}>
          <h3 className={look.h3}>뽑기에 드는 굿즈</h3>
          <span className={look.caption}>{goods.length}종</span>
        </div>
        <ul className={`${look.rows} ${s.catalog}`}>
          {goods.map((g) => (
            <ListRow
              key={g.id}
              href={`/s/market/${g.id}`}
              image={g.image}
              title={g.name}
              sub={<>{artistById(g.artistId)?.name} · {g.type} · 온라인 {won(g.price)}</>}
            />
          ))}
        </ul>
        <p className={look.caption}>누르면 시민 화면의 상품 페이지가 열립니다.</p>
      </section>
    </div>
  );
}
