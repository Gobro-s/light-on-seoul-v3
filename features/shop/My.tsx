"use client";

import { useState, type FormEvent } from "react";
import { devices, won } from "@/entities/bonseon/data";
import { sendLive } from "@/shared/demo/live";
import { Button, TextField, look } from "@/shared/ui";
import { ShopPage, type ShopCtx } from "./ShopPage";
import { logout } from "@/shared/demo/login";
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
    <div className={`${look.stack} ${s.cols}`}>
      <section className={look.card}>
        <h3 className={look.h3}>가게 정보</h3>
        <dl className={look.facts}>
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
              {alley.name}&nbsp;· {alley.dong}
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

      <div className={look.stack}>
        <form className={look.card} onSubmit={save}>
          <h3 className={look.h3}>뽑기 기준 금액</h3>
          <dl className={look.facts}>
            <div><dt>지금</dt><dd>{won(threshold)}</dd></div>
            <div><dt>처음 값</dt><dd>{won(shop.gachaThreshold)}</dd></div>
          </dl>
          <TextField
            label="새 기준 금액"
            placeholder="예: 15,000"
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
            <p className={message.ok ? look.notice : `${look.notice} ${s.error}`} role="status">
              {message.text}
            </p>
          )}
          <p className={look.caption}>바꾼 값은 뽑기 화면과 시민 가게 화면에 바로 쓰입니다.</p>
        </form>

        <section className={look.card}>
          <h3 className={look.h3}>계정</h3>
          <Button mode="neutral" full onClick={logout}>
            로그아웃
          </Button>
        </section>
      </div>
    </div>
  );
}
