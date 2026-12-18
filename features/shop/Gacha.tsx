"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { won } from "@/entities/bonseon/data";
import { sendLive } from "@/shared/demo/live";
import { Button, ListRow, TextField, look } from "@/shared/ui";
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
    <div className={`${look.stack} ${s.cols}`}>
      <div className={look.stack}>
        <section className={look.card}>
          <div className={look.cardHead}>
            <h3 className={look.h3}>{shop.name} 남은 재고</h3>
            <Link href="/shop/stock" className={look.more}>재고 보기</Link>
          </div>
          <dl className={look.facts}>
            <div><dt>남은 재고</dt><dd>{stock === null ? "…" : `${stock}개`}</dd></div>
            <div><dt>이번 분기 지급</dt><dd>{given ?? "…"}회</dd></div>
            <div><dt>기준 금액</dt><dd>{won(threshold)}</dd></div>
          </dl>
          <p className={look.caption}>처음 재고 {shop.gachaStock}개</p>
        </section>

        {empty ? (
          <section className={look.card} role="status">
            <p className={look.notice}>재고가 없어 지급할 수 없습니다.</p>
            <p className={look.caption}>재고 화면에서 서울시에 재고를 요청할 수 있습니다.</p>
            <Button href="/shop/stock" mode="outlined" size="medium">
              재고 요청하러 가기
            </Button>
          </section>
        ) : (
          <form className={look.card} onSubmit={give}>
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
            <p className={look.notice}>{status}</p>
            <Button type="submit" size="large" full disabled={!canGive}>
              {busy ? "지급하는 중" : "뽑기 1회 지급"}
            </Button>
          </form>
        )}

        {message && (
          <p className={message.ok ? look.notice : `${look.notice} ${s.error}`} role="status">
            {message.text}
          </p>
        )}
      </div>

      <section className={look.card}>
        <div className={look.cardHead}>
          <h3 className={look.h3}>오늘 지급 기록</h3>
          {todayLog.length > 0 && <span className={look.caption}>{todayLog.length}회</span>}
        </div>
        {todayLog.length ? (
          <ul className={look.rows}>
            {todayLog.map((l, i) => (
              <ListRow key={`${l.at}-${i}`} title={`결제 ${won(l.amount)}`} sub={l.at.slice(11)} end="뽑기 1회" />
            ))}
          </ul>
        ) : (
          <p className={look.notice}>오늘 지급한 뽑기가 아직 없습니다.</p>
        )}
        <p className={look.caption}>지급 기록은 운영사·서울시 화면에도 바로 보입니다.</p>
      </section>
    </div>
  );
}
