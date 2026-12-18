"use client";

import { look, ListRow } from "@/shared/ui";
import { catalogItem, feeDue, feeUnit, quarter, split, won } from "@/entities/bonseon/data";
import { myItemIds, salesOf } from "../model";
import { ArtistShell } from "./Shell";
import { Row } from "./parts";
import { Orders } from "./Works";
import s from "../artist.module.css";

/** 5-5 정산: 판매액, 수수료 10%, 받을 금액 90%, 이번 분기 참가비 */
export function Settle() {
  return (
    <ArtistShell title="정산" active="정산">
      {({ artist, live }) => {
        const items = myItemIds(artist).map((id) => ({ id, item: catalogItem(id)!, sales: salesOf(id, live) }));
        const total = items.reduce((sum, i) => sum + i.sales.amount, 0);
        const { artist: mine, ops } = split(total);
        const fee = feeDue(artist);
        return (
          <>
            <div className={look.titleBlock}>
              <h2 className={look.h2}>{quarter.label} 정산</h2>
              <p className={look.sub}>{quarter.period} 온라인 판매를 모았습니다. 결제는 운영사가 중개합니다.</p>
            </div>
            <div className={`${s.cols} ${s.colsEven}`}>
              <section className={look.card} aria-label="받을 금액">
                <h3 className={look.h3}>받을 금액</h3>
                <ul className={look.rows}>
                  <ListRow title="판매액" end={won(total)} />
                  <ListRow title="수수료 10%(운영사)" end={`- ${won(ops)}`} />
                  <ListRow title="받을 금액 90%" end={won(mine)} />
                </ul>
              </section>
              <section className={look.card} aria-label="참가비">
                <h3 className={look.h3}>이번 분기 참가비</h3>
                <dl className={look.facts}>
                  <Row k={`${quarter.label} · ${feeUnit[artist.kind]}`} v={won(fee)} />
                </dl>
                <p className={look.body}>
                  {fee === 0
                    ? `예비작가는 첫 참여 분기 참가비가 면제입니다. 다음 분기부터 ${feeUnit.exhibit}에 5만 원을 냅니다.`
                    : `${feeUnit[artist.kind]}에 분기마다 5만 원입니다. 공모에 선정되어 계약하면 운영사에 냅니다.`}
                </p>
                <p className={look.notice}>참가비는 판매 정산과 따로 냅니다. 받을 금액에서 빼지 않습니다.</p>
              </section>
              {items.map(({ id, item, sales }) => (
                <section key={id} className={look.card} aria-label={item.name}>
                  <h3 className={look.h3}>{item.kind === "work" ? `"${item.name}"` : item.name}</h3>
                  <dl className={look.facts}>
                    <Row k="가격" v={item.price ? won(item.price) : "판매하지 않음"} />
                    <Row k="팔린 수" v={`${sales.qty}${item.kind === "work" ? "점" : "개"}`} />
                    <Row k="판매액" v={won(sales.amount)} />
                  </dl>
                  <h3 className={look.h3}>최근 주문</h3>
                  <Orders lines={sales.lines} unit={item.kind === "work" ? "점" : "개"} />
                </section>
              ))}
            </div>
          </>
        );
      }}
    </ArtistShell>
  );
}
