"use client";

import Link from "next/link";
import { useState } from "react";
import { alleyById, alleys, artistById, goods, shopById, shops, won } from "@/entities/bonseon/data";
import { stockOf, thresholdOf } from "@/shared/demo/live";
import { Button, Chip } from "@/shared/ui";
import { useOpsLive } from "./model";
import s from "./ops.module.css";

const bought = goods.reduce((sum, g) => sum + g.cityBought, 0);
// 산 굿즈를 가게에 하나씩 돌려 넣으면 extra곳은 base+1개, 나머지는 base개(data.ts 재고와 같은 계산)
const base = Math.floor(bought / shops.length);
const extra = bought % shops.length;
const perShop = extra ? base + 1 : base; // 재고 막대의 가득 찬 값

export function Gacha() {
  const { live, send } = useOpsLive();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  async function refill(shopId: string) {
    setBusy(shopId);
    setMessage("");
    try {
      const next = await send({ type: "refill", shopId });
      const got = next.refills.at(-1);
      setMessage(`${shopById(shopId)?.name}에 굿즈 ${got?.amount ?? 0}개를 채워 넣었습니다.`);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "채워 넣지 못했습니다.");
    } finally {
      setBusy("");
    }
  }
  const [alleyId, setAlleyId] = useState("all");
  const rows = shops.map((shop) => {
    const given = live.gachaGiven[shop.id] ?? shop.givenThisQuarter;
    const demo = Math.max(0, given - shop.givenThisQuarter);
    return { shop, given, demo, left: Math.max(0, stockOf(shop, live)) };
  });
  const shown = rows.filter((r) => alleyId === "all" || r.shop.alleyId === alleyId);
  const recent = [...live.gachaLog].reverse().slice(0, 10);

  return (
    <div className={s.page}>
      <div className={s.kpis} style={{ ["--n" as string]: 4 }}>
        <div className={s.kpi}>
          <span>서울시 구매</span>
          <b>{bought}개</b>
          <small>굿즈 {goods.length}종 × {goods[0].cityBought}개</small>
        </div>
        <div className={s.kpi}>
          <span>배분 가게</span>
          <b>{shops.length}곳</b>
          <small>한 곳에 {extra ? `${base}~${base + 1}` : base}개씩</small>
        </div>
        <div className={s.kpi}>
          <span>이번 분기 지급</span>
          <b>{rows.reduce((sum, r) => sum + r.given, 0)}회</b>
          <small>상인 화면에서 지급하면 바로 늘어납니다</small>
        </div>
        <div className={s.kpi}>
          <span>남은 재고</span>
          <b>{rows.reduce((sum, r) => sum + r.left, 0)}개</b>
          <small>처음 재고 + 채워 넣은 수 - 시연 중 지급</small>
        </div>
      </div>

      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>가게별 재고와 지급</h2>
          <p>손님이 기준 금액 이상 사면 뽑기 1회 · 재고 막대는 배분 {perShop}개 기준</p>
        </div>
        <div className={s.chips}>
          <Chip selected={alleyId === "all"} onClick={() => setAlleyId("all")}>전체 <span className={s.count}>{shops.length}</span></Chip>
          {alleys.map((a) => (
            <Chip key={a.id} selected={alleyId === a.id} onClick={() => setAlleyId(a.id)}>{a.name}</Chip>
          ))}
        </div>
        <div className={`${s.tableWrap} ${s.gap}`}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>가게</th><th>골목</th><th className={s.num}>기준 금액</th><th className={s.num}>처음 재고</th>
                <th className={s.num}>시연 중 지급</th><th>남은 재고</th><th className={s.num}>이번 분기 지급</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ shop, given, demo, left }) => (
                <tr key={shop.id}>
                  <td className={s.nowrap}><b className={s.strong}>{shop.name}</b><span className={s.sub}>{shop.category}</span></td>
                  <td className={s.nowrap}>{alleyById(shop.alleyId)?.name}</td>
                  <td className={s.num}>{won(thresholdOf(shop, live))}</td>
                  <td className={s.num}>{shop.gachaStock}개</td>
                  <td className={s.num}>{demo}회</td>
                  <td>
                    <span className={s.barCell}>
                      <span className={s.bar}><i style={{ width: `${Math.min(100, (left / perShop) * 100)}%` }} /></span>
                      <span className={s.num}>{left}개</span>
                    </span>
                  </td>
                  <td className={s.num}>{given}회</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className={s.two}>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h2>시연 중 지급 기록</h2>
            <p>상인 화면에서 지급한 뽑기, 최근 {recent.length}건</p>
          </div>
          {recent.length ? (
            <ul className={s.rows}>
              {recent.map((l, i) => (
                <li key={`${l.at}-${i}`} className={s.row}>
                  <span className={s.grow}>
                    <b className={s.strong}>{shopById(l.shopId)?.name}</b>
                    <span className={s.sub}>{alleyById(shopById(l.shopId)?.alleyId ?? "")?.name} · {l.at}</span>
                  </span>
                  <span>결제 {won(l.amount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.note}>아직 시연 중 지급한 뽑기가 없습니다.</p>
          )}
        </section>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h2>재고 요청</h2>
            <p>상인 화면에서 보낸 요청 {live.restocks.length}건</p>
          </div>
          {live.restocks.length ? (
            <ul className={s.rows}>
              {live.restocks.map((r) => (
                <li key={r.shopId} className={s.row}>
                  <span className={s.grow}>
                    <b className={s.strong}>{shopById(r.shopId)?.name}</b>
                    <span className={s.sub}>{alleyById(shopById(r.shopId)?.alleyId ?? "")?.name} · {r.at}</span>
                  </span>
                  <Button size="small" disabled={!!busy} onClick={() => refill(r.shopId)}>채워 넣기</Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.note}>들어온 재고 요청이 없습니다.</p>
          )}
          {message && <p role="status" className={s.note}>{message}</p>}
        </section>
      </div>

      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>굿즈 배분안</h2>
          <p>굿즈 {bought}개를 가게 {extra}곳에 {base + 1}개, {shops.length - extra}곳에 {base}개씩 넣습니다</p>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr><th>굿즈</th><th>작가</th><th className={s.num}>가격</th><th>상품 페이지</th></tr>
            </thead>
            <tbody>
              {goods.map((g) => (
                <tr key={g.id}>
                  <td className={s.nowrap}><b className={s.strong}>{g.name}</b><span className={s.sub}>{g.type}</span></td>
                  <td className={s.nowrap}>{artistById(g.artistId)?.name}</td>
                  <td className={s.num}>{won(g.price)}</td>
                  <td className={s.nowrap}><Link href={`/s/market/${g.id}`} target="_blank" className={s.link}>열기</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
