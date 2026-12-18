"use client";

import { useEffect, useState, type FormEvent } from "react";
import { won } from "@/entities/bonseon/data";
import { Button, TextField } from "@/shared/ui";
import { lookupOrder, type OrderLookup } from "./api/orders";
import { CitizenPage } from "./parts";
import { ShipSteps } from "./ShipSteps";
import { cartLines } from "./store";
import s from "./s.module.css";

/** 마이: 주문번호로 주문 조회(목업 5 · 마이 주문 조회) */
export function MyScreen() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [found, setFound] = useState<OrderLookup | null>(null);
  const [busy, setBusy] = useState(false);

  async function look(value: string) {
    setBusy(true);
    setError("");
    setFound(null);
    try {
      const r = await lookupOrder(value);
      if (r.ok) setFound(r.value);
      else setError(r.error);
    } catch {
      setError("주문을 불러오지 못했습니다. 잠시 뒤 다시 해 주십시오.");
    } finally {
      setBusy(false);
    }
  }

  // 주문 완료 화면의 "마이에서 보기"는 주문번호를 주소에 실어 보낸다: 다시 입력하지 않고 바로 보이게
  useEffect(() => {
    const given = new URLSearchParams(location.search).get("code");
    if (given) {
      setCode(given); // eslint-disable-line react-hooks/set-state-in-effect -- 주소의 주문번호는 첫 그리기 뒤에만 읽을 수 있다
      void look(given);
    }
  }, []);

  function find(e: FormEvent) {
    e.preventDefault();
    void look(code);
  }

  return (
    <CitizenPage title="마이" tab="마이">
      <section className={`${s.card} ${s.lookup}`} aria-labelledby="lookup">
        <h2 id="lookup" className={s.h3}>
          주문 조회
        </h2>
        <p className={s.caption}>주문 완료 화면이나 문자로 받은 주문번호를 넣어 주세요.</p>
        <form onSubmit={find} noValidate className={s.formCol}>
          <TextField label="주문번호" hint="예: LOS-1219-7K4Q2M" value={code} maxLength={20} onChange={(e) => setCode(e.target.value)} />
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="large" full disabled={busy}>
            {busy ? "찾는 중" : "조회하기"}
          </Button>
        </form>
      </section>
      {found && <OrderCard order={found} />}
    </CitizenPage>
  );
}

function OrderCard({ order }: { order: OrderLookup }) {
  return (
    <div className={s.card}>
      <div className={s.priceRow}>
        <b className={s.body}>{order.code}</b>
        <span className={s.caption}>{order.at}</span>
      </div>
      <ShipSteps status={order.status} tracking={order.tracking} />
      <ul className={s.rows}>
        {cartLines(order.items).map((l) => (
          <li key={l.id} className={s.summaryLine}>
            <span>
              {l.name} × {l.qty}
            </span>
            <b>{won(l.price * l.qty)}</b>
          </li>
        ))}
      </ul>
      <div className={s.priceRow}>
        <span className={s.caption}>결제 금액</span>
        <b className={s.body}>{won(order.total)}</b>
      </div>
    </div>
  );
}
