"use client";

import { useEffect, useState, type FormEvent } from "react";
import { won } from "@/entities/bonseon/data";
import { Button, Tag, TextField } from "@/shared/ui";
import { lookupGuestOrder, type GuestOrder } from "./api/orders";
import { CitizenPage } from "./parts";
import { ShipSteps } from "./ShipSteps";
import { cartLines, useMyOrderIds, useMyPhone } from "./store";
import s from "./citizen.module.css";

/** 마이: 비회원 이용 안내, 이 기기에서 한 주문의 배송 현황, 다른 기기에서 한 주문 조회 */
export function MyScreen() {
  const ids = useMyOrderIds();
  const phone = useMyPhone();
  const [mine, setMine] = useState<GuestOrder[] | null>(null);

  useEffect(() => {
    if (ids === undefined || phone === undefined) return;
    if (!ids.length || !phone) {
      setMine([]); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage는 브라우저에서만 읽힌다
      return;
    }
    Promise.all(ids.map((code) => lookupGuestOrder(code, phone)))
      .then((rs) => setMine(rs.flatMap((r) => (r.ok ? [r.value] : [])).reverse()))
      .catch(() => setMine([]));
  }, [ids, phone]);

  return (
    <CitizenPage title="마이" tab="마이">
      <section className={s.card} aria-labelledby="me">
        <div className={s.cardHead}>
          <h2 id="me" className={s.h3}>
            비회원으로 이용 중입니다
          </h2>
          <Tag tone="accent">비회원</Tag>
        </div>
        <p className={s.caption}>가입 없이 삽니다. 주문 번호와 연락처로 배송 현황을 봅니다.</p>
      </section>

      <section aria-labelledby="orders">
        <h2 id="orders" className={s.h3}>
          이 기기에서 한 주문
        </h2>
        {mine === null ? (
          <p className={s.caption}>주문 기록을 불러오는 중입니다.</p>
        ) : mine.length === 0 ? (
          <p className={`${s.empty} ${s.lines}`}>{"아직 주문이 없습니다.\n바닥 작품 QR이나 구매 탭에서 살 수 있습니다."}</p>
        ) : (
          <ul className={s.orderList}>
            {mine.map((o) => (
              <li key={o.code}>
                <OrderCard order={o} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <LookupForm />

      <div className={s.actions}>
        <Button mode="neutral" size="large" full href="/">
          처음 화면으로
        </Button>
      </div>
    </CitizenPage>
  );
}

function OrderCard({ order }: { order: GuestOrder }) {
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
      <p className={s.caption}>받을 주소: {order.address}</p>
      <div className={s.priceRow}>
        <span className={s.caption}>결제 금액</span>
        <b className={s.body}>{won(order.total)}</b>
      </div>
    </div>
  );
}

/** 다른 기기에서 한 주문도 주문 번호와 연락처로 찾는다 */
function LookupForm() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [found, setFound] = useState<GuestOrder | null>(null);
  const [busy, setBusy] = useState(false);

  async function find(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setFound(null);
    try {
      const r = await lookupGuestOrder(code, phone);
      if (r.ok) setFound(r.value);
      else setError(r.error);
    } catch {
      setError("주문을 불러오지 못했습니다. 잠시 뒤 다시 해 주십시오.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={s.card} aria-labelledby="lookup">
      <h2 id="lookup" className={s.h3}>
        비회원 주문 조회
      </h2>
      <form onSubmit={find} noValidate className={s.formCol}>
        <TextField label="주문 번호" hint="예: LOS-123456" value={code} maxLength={20} onChange={(e) => setCode(e.target.value)} />
        <TextField label="연락처" hint="예: 010-1234-5678" type="tel" inputMode="tel" autoComplete="tel" maxLength={13} value={phone} onChange={(e) => setPhone(e.target.value)} />
        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" mode="outlined" full disabled={busy}>
          {busy ? "찾는 중" : "주문 찾기"}
        </Button>
      </form>
      {found && <OrderCard order={found} />}
    </section>
  );
}
