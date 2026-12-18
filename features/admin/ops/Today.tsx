"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  alleyById, alleys, applications, artistById, COMMISSION, devicesOf, FEE, quarter, shopsOf, trackLabel, won, worksOf,
} from "@/entities/bonseon/data";
import { themeOf } from "@/shared/demo/live";
import { Button, Dialog, Tag } from "@/shared/ui";
import {
  commissionOf, feePayers, feeTotal, itemsText, mask, newestFirst, ranked, salesOf, useOpsLive,
} from "./model";
import s from "./ops.module.css";

export function Today() {
  const { live } = useOpsLive();
  const received = [...applications, ...live.applications];
  const waiting = received.filter((a) => !live.decisions[a.id]).length;
  const sales = salesOf(live.orders);
  const recent = newestFirst(live.orders).slice(0, 5);
  const top = useMemo(() => ranked(live.scans).slice(0, 3), [live.scans]);

  return (
    <div className={s.page}>
      <div className={s.kpis}>
        <Link href="/admin/applications" className={s.kpi}>
          <span>심사 대기</span>
          <b>{waiting}건</b>
          <small>다음 분기 접수 {received.length}건 중</small>
        </Link>
        <Link href="/admin/orders" className={s.kpi}>
          <span>수수료 수입</span>
          <b>{won(commissionOf(live.orders))}</b>
          <small>판매 {won(sales)}의 {COMMISSION * 100}%</small>
        </Link>
        <Link href="/admin/artists" className={s.kpi}>
          <span>참가비 수입</span>
          <b>{won(feeTotal)}</b>
          <small>{feePayers}명 × {won(FEE)}, 예비작가 첫 분기 면제</small>
        </Link>
      </div>

      <div className={s.two}>
        <section className={s.card}>
          <div className={s.cardHead}>
            <h2>최근 주문</h2>
            <Link href="/admin/orders" className={s.link}>주문 전체</Link>
          </div>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr><th>시각</th><th>구매자</th><th>품목</th><th className={s.num}>금액</th><th className={s.num}>수수료</th></tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o.id}>
                    <td className={s.nowrap}>{o.at.slice(5)}</td>
                    <td className={s.nowrap}>{mask(o.buyer.name)} <span className={s.sub}>{o.buyer.mode === "member" ? "회원" : "비회원"}</span></td>
                    <td>{itemsText(o)}</td>
                    <td className={s.num}>{won(o.total)}</td>
                    <td className={s.num}>{won(Math.round(o.total * COMMISSION))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className={s.card}>
          <div className={s.cardHead}>
            <h2>우수작가 후보</h2>
            <Link href="/admin/scans" className={s.link}>QR 집계</Link>
          </div>
          <ol className={`${s.rows} ${s.lined}`}>
            {top.map(({ work, scans, index }, i) => {
              const artist = artistById(work.artistId);
              const picked = live.soloPicks.includes(work.id);
              return (
                <li key={work.id} className={s.row}>
                  {i < 3 ? <Medal n={i + 1} /> : <span className={s.rank}>{i + 1}</span>}
                  <div className={s.grow}>
                    <div className={s.tags}>
                      <b className={s.strong}>{artist?.name}</b>
                      {artist?.track && <Tag tone="muted">{trackLabel[artist.track]}</Tag>}
                      {picked && <Tag tone="accent">확정</Tag>}
                    </div>
                    <span className={s.sub}>{work.title} · {alleyById(work.alleyId)?.name}</span>
                    <span className={s.sub}>스캔 {scans}회 · 장비 평균의 {index.toFixed(2)}배</span>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className={`${s.note} ${s.gap}`}>순위는 같은 장비 안 비율로 매깁니다. 개인전 기간 {quarter.soloWeeks}</p>
        </section>
      </div>

      <section className={s.card}>
        <div className={s.cardHead}>
          <h2>골목별 현황</h2>
          <p>{quarter.label} 누적, QR 스캔과 뽑기 지급은 실시간</p>
        </div>
        <div className={s.tiles}>
          {alleys.map((a) => {
            const scans = worksOf(a.id).reduce((sum, w) => sum + (live.scans[w.id] ?? 0), 0);
            const given = shopsOf(a.id).reduce((sum, sh) => sum + (live.gachaGiven[sh.id] ?? 0), 0);
            return (
              <div key={a.id} className={s.tile}>
                <b>{a.name}</b>
                <span className={s.sub}>{themeOf(a, live)}</span>
                <dl className={s.mini}>
                  <dt>QR 스캔</dt><dd>{scans.toLocaleString("ko-KR")}회</dd>
                  <dt>뽑기 지급</dt><dd>{given}회</dd>
                  <dt>장비</dt><dd>{devicesOf(a.id).length}대 · {worksOf(a.id).length}점</dd>
                </dl>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

/** 1~3등 메달. 모양은 Figma 견본 그대로, 색은 tokens.css의 --medal-n */
function Medal({ n }: { n: number }) {
  return (
    <svg className={s.medal} data-rank={n} width="32" height="44" viewBox="0 0 32 44" role="img" aria-label={`${n}등`}>
      <path className={s.ribbon} d="M7 18H25V44L16 38.5L7 44Z" />
      <circle className={s.disc} cx="16" cy="16" r="16" />
      <circle className={s.ring} cx="16" cy="16" r="12.5" strokeWidth="2" />
      <text x="16" y="16" dy="0.36em" textAnchor="middle" fontSize="17" fontWeight="900">{n}</text>
    </svg>
  );
}

export function ResetButton() {
  const { send } = useOpsLive();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function reset() {
    setBusy(true);
    setError("");
    try {
      await send({ type: "reset" });
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "처리하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Button mode="neutral" size="small" onClick={() => setOpen(true)}>시연 초기화</Button>
      <Dialog open={open} title="시연 초기화" onClose={() => setOpen(false)}>
        <p className={s.plain}>주문, QR 스캔, 뽑기 지급, 심사 판정, 우수작가를 시연 처음 상태로 되돌립니다. 다섯 화면 모두에 적용됩니다.</p>
        {error && <p role="alert" className={s.plain}>{error}</p>}
        <div className={`${s.actions} ${s.end}`}>
          <Button mode="neutral" onClick={() => setOpen(false)}>취소</Button>
          <Button onClick={reset} disabled={busy}>초기화</Button>
        </div>
      </Dialog>
    </>
  );
}
