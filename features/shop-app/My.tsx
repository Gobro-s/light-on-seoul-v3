"use client";

import { useState, type FormEvent } from "react";
import { devices, won } from "@/entities/bonseon/data";
import { sendLive } from "@/shared/demo/live";
import { Button, TextField } from "@/shared/ui";
import { ShopPage, type ShopCtx } from "./ShopPage";
import { keys, setStored } from "./store";
import s from "./shop.module.css";

export function My() {
  return (
    <ShopPage title="마이" tab="마이">
      {(ctx) => <MyBody {...ctx} />}
    </ShopPage>
  );
}

function MyBody({ shop, alley, threshold }: ShopCtx) {
  const [raw, setRaw] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const device = devices.find((d) => d.id === shop.nearDeviceId)!;
  const amount = Number(raw);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!amount || busy) return;
    setBusy(true);
    try {
      await sendLive({ type: "threshold", shopId: shop.id, amount });
      setMessage({ ok: true, text: `기준 금액을 ${won(amount)}으로 바꿨습니다.` });
      setRaw("");
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : "저장하지 못했습니다." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className={s.section}>
        <h2>가게 정보</h2>
        <dl className={s.info}>
          <div>
            <dt>가게 이름</dt>
            <dd>{shop.name}</dd>
          </div>
          <div>
            <dt>업종</dt>
            <dd>{shop.category}</dd>
          </div>
          <div>
            <dt>골목</dt>
            <dd>
              {alley.name} · {alley.dong}
            </dd>
          </div>
          <div>
            <dt>귀갓길</dt>
            <dd>
              {alley.route} · {alley.lengthM}m
            </dd>
          </div>
          <div>
            <dt>가게 앞 장비</dt>
            <dd>
              {device.no}번 장비 · 골목 시작에서 {device.positionM}m
            </dd>
          </div>
        </dl>
      </section>

      <form className={s.section} onSubmit={save}>
        <h2>뽑기 기준 금액</h2>
        <p className={s.muted}>
          지금 {won(threshold)} · 처음 값 {won(shop.gachaThreshold)}
        </p>
        <TextField
          label="새 기준 금액"
          hint="예: 15,000"
          inputMode="numeric"
          autoComplete="off"
          value={raw ? amount.toLocaleString("ko-KR") : ""}
          onChange={(e) => {
            setRaw(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 8));
            setMessage(null);
          }}
        />
        <Button type="submit" full disabled={!amount || busy}>
          기준 금액 저장
        </Button>
        {message && (
          <p className={message.ok ? s.done : s.error} role="status">
            {message.text}
          </p>
        )}
        <p className={s.source}>바꾼 값은 뽑기 화면과 시민 가게 화면에 바로 쓰입니다.</p>
      </form>

      <section className={s.section}>
        <h2>계정</h2>
        <Button href="/shop/login" mode="outlined" full>
          다른 가게로 바꾸기
        </Button>
        <Button mode="neutral" full onClick={() => setStored(keys.shop, null)}>
          로그아웃
        </Button>
      </section>
    </>
  );
}
