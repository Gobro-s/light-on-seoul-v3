"use client";

import { useEffect, useState } from "react";
import { artistById, catalogItem, COMMISSION, split, won } from "@/entities/bonseon/data";
import type { ShipStatus } from "@/features/citizen-app/api/orders";
import { Button, Chip, Dropdown, Tag } from "@/shared/ui";
import { listShipping, setShipping, type Shipping } from "./api/shipping";
import { mask, newestFirst, salesOf, settlement, useOpsLive } from "./model";
import s from "./ops.module.css";

const buyers = ["전체", "회원", "비회원"] as const;
const pct = (n: number) => `${Math.round(n * 100)}%`;
const PAGE = 20;

export function Orders() {
  const { live } = useOpsLive();
  const [buyer, setBuyer] = useState<(typeof buyers)[number]>("전체");
  const [limit, setLimit] = useState(PAGE);
  const [ship, setShip] = useState<Record<string, Shipping> | null>(null);
  const [shipError, setShipError] = useState("");
  useEffect(() => {
    listShipping().then(setShip).catch(() => setShipError("배송 현황을 불러오지 못했습니다."));
  }, [live.revision]);
  async function changeShip(code: string, next: Shipping) {
    setShip((m) => ({ ...m, [code]: next }));
    try {
      await setShipping(code, next.status, next.tracking ?? "");
    } catch {
      setShipError(`${code} 배송 현황을 바꾸지 못했습니다. 새로 고쳐 주십시오.`);
    }
  }
  const all = newestFirst(live.orders);
  const match = (mode: "member" | "guest", b: (typeof buyers)[number]) => b === "전체" || (b === "회원") === (mode === "member");
  const shown = all.filter((o) => match(o.buyer.mode, buyer));
  const rows = settlement(live.orders);
  const sales = salesOf(live.orders);
  const total = rows.reduce(
    (t, r) => ({ amount: t.amount + r.amount, artist: t.artist + r.artist, ops: t.ops + r.ops, qty: t.qty + r.qty }),
    { amount: 0, artist: 0, ops: 0, qty: 0 },
  );

  return (
    <div className={s.page}>
      <div className={s.kpis} style={{ ["--n" as string]: 4 }}>
        <div className={s.kpi}>
          <span>온라인 판매</span>
          <b>{won(sales)}</b>
          <small>주문 {all.length}건 · 작품과 굿즈</small>
        </div>
        <div className={s.kpi}>
          <span>작가 정산</span>
          <b>{won(total.artist)}</b>
          <small>판매액의 {pct(1 - COMMISSION)}, 작가 {rows.length}명</small>
        </div>
        <div className={s.kpi}>
          <span>수수료 수입</span>
          <b>{won(total.ops)}</b>
          <small>판매액의 {pct(COMMISSION)}</small>
        </div>
        <div className={s.kpi}>
          <span>회원 · 비회원 주문</span>
          <b>{all.filter((o) => o.buyer.mode === "member").length} · {all.filter((o) => o.buyer.mode === "guest").length}건</b>
          <small>구매자 이름은 가려서 표시합니다</small>
        </div>
      </div>

      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>주문 목록</h2>
          <p>새 주문이 위에, 시민 화면에서 사면 바로 더해집니다</p>
        </div>
        <div className={s.chips}>
          {buyers.map((b) => (
            <Chip key={b} selected={buyer === b} onClick={() => { setBuyer(b); setLimit(PAGE); }}>
              {b} <span className={s.count}>{all.filter((o) => match(o.buyer.mode, b)).length}</span>
            </Chip>
          ))}
        </div>
        {shipError && <p role="alert">{shipError}</p>}
        <div className={`${s.tableWrap} ${s.gap}`}>
          <table className={s.table}>
            <thead>
              <tr><th>주문</th><th>구매자</th><th>품목</th><th className={s.num}>금액</th><th className={s.num}>작가 {pct(1 - COMMISSION)}</th><th className={s.num}>수수료 {pct(COMMISSION)}</th><th>배송</th></tr>
            </thead>
            <tbody>
              {shown.slice(0, limit).map((o) => {
                const part = split(o.total);
                return (
                  <tr key={o.id}>
                    <td className={s.nowrap}>{o.id}<span className={s.sub}>{o.at}</span></td>
                    <td className={s.nowrap}>{mask(o.buyer.name)}<span className={s.sub}>{o.buyer.mode === "member" ? "회원" : "비회원"}</span></td>
                    <td>
                      {o.items.map((l) => {
                        const item = catalogItem(l.id);
                        return (
                          <span key={l.id} className={s.tags}>
                            <Tag tone="muted">{item?.kind === "goods" ? "굿즈" : "작품"}</Tag>
                            {item?.name ?? l.id}{"\u00a0×\u00a0"}{l.qty}
                          </span>
                        );
                      })}
                    </td>
                    <td className={s.num}>{won(o.total)}</td>
                    <td className={s.num}>{won(part.artist)}</td>
                    <td className={s.num}>{won(part.ops)}</td>
                    <td>
                      {ship?.[o.id] ? (
                        <>
                          <Dropdown
                            aria-label={`${o.id} 배송 단계`}
                            options={["결제완료", "배송준비", "배송중", "배송완료"]}
                            value={ship[o.id].status}
                            onChange={(e) => changeShip(o.id, { ...ship[o.id], status: e.target.value as ShipStatus })}
                          />
                          {ship[o.id].address && <span className={s.sub}>{ship[o.id].address} · {ship[o.id].phone}</span>}
                        </>
                      ) : (
                        <span className={s.sub}>{ship ? "시연 주문" : "…"}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {shown.length > limit && (
          <div className={s.more}>
            <Button mode="neutral" onClick={() => setLimit(limit + PAGE)}>더 보기 · 남은 {shown.length - limit}건</Button>
          </div>
        )}
      </section>

      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>작가별 정산</h2>
          <p>판매액을 작가 {pct(1 - COMMISSION)}, 수수료 {pct(COMMISSION)}로 나눕니다</p>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr><th>작가</th><th>종류</th><th className={s.num}>수량</th><th className={s.num}>판매액</th><th className={s.num}>작가 정산</th><th className={s.num}>수수료</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.artistId}>
                  <td className={`${s.nowrap} ${s.strong}`}>{artistById(r.artistId)?.name}</td>
                  <td className={s.nowrap}>{r.kind === "goods" ? "굿즈 작가" : "전시 작가"}</td>
                  <td className={s.num}>{r.qty}</td>
                  <td className={s.num}>{won(r.amount)}</td>
                  <td className={s.num}>{won(r.artist)}</td>
                  <td className={s.num}>{won(r.ops)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>합계</td><td />
                <td className={s.num}>{total.qty}</td>
                <td className={s.num}>{won(total.amount)}</td>
                <td className={s.num}>{won(total.artist)}</td>
                <td className={s.num}>{won(total.ops)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
