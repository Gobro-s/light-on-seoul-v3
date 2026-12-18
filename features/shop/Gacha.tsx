"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { won } from "@/entities/bonseon/data";
import { sendLive } from "@/shared/demo/live";
import { Button, TextField } from "@/shared/ui";
import { ShopPage, type ShopCtx } from "./ShopPage";
import s from "./shop.module.css";

export function Gacha() {
  return (
    <ShopPage title="뽑기 지급" tab="뽑기">
      {(ctx) => <GachaBody {...ctx} />}
    </ShopPage>
  );
}

function GachaBody({ shop, live, setLive, threshold, given, stock }: ShopCtx) {
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  // 공유 상태의 지급 기록(서버가 서울 시각 "YYYY-MM-DD HH:MM"으로 찍음) 중 이 가게 오늘 것
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }); // YYYY-MM-DD
  const todayLog = (live?.gachaLog ?? []).filter((l) => l.shopId === shop.id && l.at.startsWith(today)).reverse();

  const amount = Number(raw);
  const empty = stock !== null && stock <= 0;
  const enough = amount >= threshold;
  const canGive = !!live && !busy && !empty && enough;

  async function give(e: FormEvent) {
    e.preventDefault();
    if (!canGive) return;
    setBusy(true);
    setMessage(null);
    try {
      const next = await sendLive({ type: "gacha", shopId: shop.id, amount });
      setLive(next);
      const left = shop.gachaStock - (next.gachaGiven[shop.id] - shop.givenThisQuarter);
      setMessage({ ok: true, text: `${won(amount)} 결제에 뽑기 1회를 지급했습니다. 남은 재고는 ${left}개입니다.` });
      setRaw("");
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "지급하지 못했습니다. 한 번 더 눌러 주십시오." });
    } finally {
      setBusy(false);
    }
  }

  let status = `${won(threshold)} 이상 결제하면 뽑기 1회를 드립니다.`;
  if (raw && !enough) status = `기준 금액보다 ${won(threshold - amount)} 적습니다.`;
  if (raw && enough) status = "뽑기 1회를 드릴 수 있습니다.";

  return (
    <div className={s.cols}>
      <div className={s.stack}>
        <section className={s.hero}>
          <div className={s.heroMain}>
            <span className={s.label}>{shop.name} 남은 재고</span>
            <strong className={s.big}>{stock === null ? "…" : `${stock}개`}</strong>
            <span className={s.muted}>
              처음 재고 {shop.gachaStock}개 · 이번 분기 지급 {given ?? "…"}회
            </span>
          </div>
          <Link href="/shop/stock" className={s.more}>
            재고 보기
          </Link>
        </section>

        {empty ? (
          <section className={s.notice} role="status">
            <strong>재고가 없어 지급할 수 없습니다.</strong>
            <span>재고 화면에서 서울시에 재고를 요청할 수 있습니다.</span>
            <Button href="/shop/stock" mode="outlined" size="medium">
              재고 요청하러 가기
            </Button>
          </section>
        ) : (
          <form className={s.form} onSubmit={give}>
            <TextField
              label="손님 결제 금액"
              hint="예: 15,000"
              inputMode="numeric"
              autoComplete="off"
              value={raw ? amount.toLocaleString("ko-KR") : ""}
              onChange={(e) => {
                setRaw(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8));
                setMessage(null);
              }}
            />
            <p className={raw && enough ? s.ok : s.muted}>{status}</p>
            <Button type="submit" size="large" full disabled={!canGive}>
              {busy ? "지급하는 중" : "뽑기 1회 지급"}
            </Button>
          </form>
        )}

        {message && (
          <p className={message.ok ? s.done : s.error} role="status">
            {message.text}
          </p>
        )}
      </div>

      <section className={s.section}>
        <div className={s.sectionHead}>
          <h2>오늘 지급 기록</h2>
          {todayLog.length > 0 && <span className={s.muted}>{todayLog.length}회</span>}
        </div>
        {todayLog.length ? (
          <ul className={s.rows}>
            {todayLog.map((l, i) => (
              <li key={`${l.at}-${i}`}>
                <span>{l.at.slice(11)}</span>
                <span>결제 {won(l.amount)}</span>
                <b>뽑기 1회</b>
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.empty}>오늘 지급한 뽑기가 아직 없습니다.</p>
        )}
        <p className={s.source}>지급 기록은 운영사·서울시 화면에도 바로 보입니다.</p>
      </section>
    </div>
  );
}
