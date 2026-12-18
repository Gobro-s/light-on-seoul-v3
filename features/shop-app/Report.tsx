"use client";

import type { CSSProperties } from "react";
import { alleySource, openData, scanHours, shopsOf, won } from "@/entities/bonseon/data";
import { ShopPage, type ShopCtx } from "./ShopPage";
import s from "./shop.module.css";

export function Report() {
  return (
    <ShopPage title="운영 리포트" tab="운영 리포트">
      {(ctx) => <ReportBody {...ctx} />}
    </ShopPage>
  );
}

const h = (pct: number) => ({ "--h": `${pct}%` }) as CSSProperties;
const row = (prefix: string) => openData.rows.find((r) => r.label.startsWith(prefix))!;

function ReportBody({ shop, alley, live, threshold, given, stock }: ShopCtx) {
  const neighbors = shopsOf(alley.id).map((x) => ({ x, n: live?.gachaGiven[x.id] ?? x.givenThisQuarter }));
  const maxGiven = Math.max(1, ...neighbors.map((v) => v.n));
  const peak = scanHours.reduce((a, b) => (b.pct > a.pct ? b : a));
  const maxPct = peak.pct;
  const sales = row("점포당");
  const night = row("21~24시 유동");

  return (
    <>
      <section className={s.section}>
        <h2>우리 가게 뽑기 지급</h2>
        <dl className={s.stats}>
          <div>
            <dt>이번 분기 지급</dt>
            <dd>{given === null ? "…" : `${given}회`}</dd>
          </div>
          <div>
            <dt>남은 재고</dt>
            <dd>{stock === null ? "…" : `${stock}개`}</dd>
          </div>
          <div>
            <dt>기준 금액</dt>
            <dd>{won(threshold)}</dd>
          </div>
        </dl>
      </section>

      <figure className={s.chart}>
        <figcaption className={s.sectionHead}>
          <h2>우리 골목 가게 3곳</h2>
          <span className={s.muted}>이번 분기 뽑기 지급 · 단위 회</span>
        </figcaption>
        <ul className={s.hbars}>
          {neighbors.map(({ x, n }) => (
            <li key={x.id}>
              <span className={x.id === shop.id ? s.hbarNameOn : undefined}>{x.name}</span>
              <span className={s.track}>
                <span className={x.id === shop.id ? s.fillOn : s.fill} style={h((n / maxGiven) * 100)} />
              </span>
              <b>{n}</b>
            </li>
          ))}
        </ul>
        <p className={s.source}>출처: Light On Seoul 뽑기 지급 기록(시연용)</p>
      </figure>

      <figure className={s.chart}>
        <figcaption className={s.sectionHead}>
          <h2>시간대별 QR 스캔 비중</h2>
          <span className={s.muted}>테마길 5곳 · 단위 %</span>
        </figcaption>
        <div className={s.vbars}>
          {scanHours.map((v) => (
            <div key={v.hour} className={s.vbar}>
              <b>{v.pct}</b>
              <span className={s.column}>
                <span className={v === peak ? s.fillOn : s.fill} style={h((v.pct / maxPct) * 100)} />
              </span>
              <span>{v.hour}</span>
            </div>
          ))}
        </div>
        <p className={s.muted}>
          {peak.hour} 비중이 {peak.pct}%로 가장 높습니다.
        </p>
        <p className={s.source}>출처: Light On Seoul QR 스캔 집계, 이번 분기 18시~24시(시연용)</p>
      </figure>

      <section className={s.basis}>
        <h2>근거</h2>
        <p className={s.lead}>{openData.takeaway.replace(/씀$/, "씁니다.")}</p>
        <dl className={s.facts}>
          {[night, sales].map((r) => (
            <div key={r.label}>
              <dt>
                {r.label}({r.ratio})
              </dt>
              <dd>
                골목상권 {r.alley} · 발달상권 {r.developed}
              </dd>
            </div>
          ))}
        </dl>
        <p className={s.muted}>
          우리 골목 상권: {alley.zones.map((z) => `${z.name}(${z.kind}) 점포 ${z.stores}곳 중 야간 관련 ${z.nightStores}곳`).join(", ")}
        </p>
        <p className={s.source}>
          출처: {openData.source}. {alleySource}
        </p>
      </section>
    </>
  );
}
