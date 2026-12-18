"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { COMMISSION, won } from "@/entities/bonseon/data";
import { useLive } from "@/shared/demo/live";
import { Button, Stepper, Tag, TextField } from "@/shared/ui";
import { CitizenPage, Qty, Thumb } from "./parts";
import { placeGuestOrder, type GuestOrder } from "./api/orders";
import { ShipSteps } from "./ShipSteps";
import { cartLines, clearCart, maxQty, rememberOrder, setCartQty, useCart } from "./store";
import s from "./citizen.module.css";

const STEPS = ["장바구니", "주문 정보", "주문 완료"] as const;
const DEMO_PAY = "시연용 결제입니다.\n실제 결제나 카드 정보 입력은 없습니다.";
const kindLabel = { work: "작품", goods: "굿즈" } as const;

/** 장바구니(이 기기에 저장) */
export function CartScreen() {
  const cart = useCart();
  const live = useLive();
  const lines = cartLines(cart ?? []);
  const total = lines.reduce((n, l) => n + l.price * l.qty, 0);

  return (
    <CitizenPage title="장바구니" tab="구매" back>
      <Stepper steps={STEPS} current={0} />
      {cart && lines.length === 0 ? (
        <div className={s.card}>
          <p className={s.body}>장바구니가 비어 있습니다.</p>
          <Button mode="outlined" href="/s/market">
            굿즈와 작품 보러 가기
          </Button>
        </div>
      ) : (
        <div className={s.checkout}>
          <ul className={s.cartList}>
            {lines.map((l) => (
              <li key={l.id} className={s.cartLine}>
                <Thumb src={l.image} size={72} />
                <div className={s.rowText}>
                  <span>{kindLabel[l.kind]}</span>
                  <b>{l.name}</b>
                  <span className={s.rowPrice}>{won(l.price * l.qty)}</span>
                  <div className={s.cartTools}>
                    <Qty value={l.qty} max={live ? maxQty(l.id, live.orders) : l.qty} onChange={(n) => setCartQty(l.id, n)} />
                    <Button mode="text" size="small" onClick={() => setCartQty(l.id, 0)}>
                      빼기
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <aside className={s.card} aria-label="결제 금액">
            <div className={s.priceRow}>
              <span className={s.body}>합계</span>
              <b className={s.price}>{won(total)}</b>
            </div>
            <p className={s.caption}>결제 금액의 {Math.round((1 - COMMISSION) * 100)}%는 작가에게 갑니다.</p>
            <Button size="large" full href="/s/checkout" aria-disabled={!lines.length}>
              주문하기
            </Button>
          </aside>
        </div>
      )}
    </CitizenPage>
  );
}

/** 결제: 비회원만(가입 없이 이름·연락처·주소). 카드 번호 칸 없음. 서버가 DB orders에 저장 → 주문 완료 */
export function CheckoutScreen() {
  const cart = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; address?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<GuestOrder | null>(null);
  const lines = cartLines(cart ?? []);
  const total = lines.reduce((n, l) => n + l.price * l.qty, 0);

  // 심사위원이 칸을 직접 채우지 않고 바로 결제해 보게 하는 시연 값
  function fillDemo() {
    setName("홍길동");
    setPhone("010-1234-5678");
    setAddress("서울 도봉구 도봉로150다길 12, 101호");
    setErrors({});
  }

  async function pay(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setBusy(true);
    try {
      const r = await placeGuestOrder({ name, phone, address, items: lines.map((l) => ({ id: l.id, qty: l.qty })) });
      if (!r.ok) {
        setErrors({ [r.field ?? "form"]: r.error });
        return;
      }
      rememberOrder(r.value.code, phone.replace(/\D/g, ""));
      clearCart();
      setDone(r.value);
    } catch {
      setErrors({ form: "결제하지 못했습니다. 다시 눌러 주십시오." });
    } finally {
      setBusy(false);
    }
  }

  if (done) return <OrderDone order={done} />;

  return (
    <CitizenPage title="주문 정보" tab="구매" back>
      <Stepper steps={STEPS} current={1} />
      {cart && lines.length === 0 ? (
        <div className={s.card}>
          <p className={s.body}>주문할 상품이 없습니다.</p>
          <Button mode="outlined" href="/s/market">
            굿즈와 작품 보러 가기
          </Button>
        </div>
      ) : (
        <form className={s.checkout} onSubmit={pay} noValidate>
          <div className={s.formCol}>
            <section className={s.card} aria-labelledby="buyer">
              <div className={s.cardHead}>
                <h2 id="buyer" className={s.h3}>
                  주문자
                </h2>
                <Tag tone="accent">비회원</Tag>
              </div>
                  <Button type="button" mode="outlined" size="small" onClick={fillDemo}>
                    시연용 비회원 정보 넣기
                  </Button>
                  <TextField label="받는 분" hint="예: 홍길동" autoComplete="name" maxLength={20} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
                  <TextField
                    label="연락처"
                    hint="예: 010-1234-5678"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={13}
                    value={phone}
                    error={errors.phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <TextField
                    label="받을 주소"
                    hint="예: 서울 도봉구 도봉로150다길 12, 101호"
                    autoComplete="street-address"
                    maxLength={200}
                    value={address}
                    error={errors.address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
            </section>
            <section className={s.card} aria-labelledby="payway">
              <h2 id="payway" className={s.h3}>
                결제 수단
              </h2>
              <p className={`${s.notice} ${s.lines}`}>{DEMO_PAY}</p>
            </section>
          </div>

          <aside className={s.card} aria-label="주문 내역">
            <ul className={s.rows}>
              {lines.map((l) => (
                <li key={l.id} className={s.summaryLine}>
                  <span>
                    {l.name} × {l.qty}
                  </span>
                  <b>{won(l.price * l.qty)}</b>
                </li>
              ))}
            </ul>
            <div className={s.priceRow}>
              <span className={s.body}>결제 금액</span>
              <b className={s.price}>{won(total)}</b>
            </div>
            {errors.form && (
              <p className={s.error} role="alert">
                {errors.form}
              </p>
            )}
            <Button type="submit" size="large" full disabled={busy || !lines.length}>
              {busy ? "결제하는 중" : `${won(total)} 결제하기`}
            </Button>
          </aside>
        </form>
      )}
    </CitizenPage>
  );
}

function OrderDone({ order }: { order: GuestOrder }) {
  const lines = cartLines(order.items);
  return (
    <CitizenPage title="주문 완료" tab="구매">
      <Stepper steps={STEPS} current={2} />
      <section className={s.card} aria-labelledby="done">
        <div className={s.titleBlock}>
          <h2 id="done" className={s.h2}>
            주문을 받았습니다
          </h2>
        </div>
        <dl className={s.facts}>
          <div>
            <dt>주문 번호</dt>
            <dd>{order.code}</dd>
          </div>
          <div>
            <dt>결제 금액</dt>
            <dd>{won(order.total)}</dd>
          </div>
          <div>
            <dt>받을 주소</dt>
            <dd>{order.address}</dd>
          </div>
        </dl>
        <ShipSteps status={order.status} tracking={order.tracking} />
        <ul className={s.rows}>
          {lines.map((l) => (
            <li key={l.id} className={s.summaryLine}>
              <span>
                {l.name} × {l.qty}
              </span>
              <b>{won(l.price * l.qty)}</b>
            </li>
          ))}
        </ul>
        <p className={`${s.caption} ${s.lines}`}>{DEMO_PAY}</p>
      </section>
      <div className={s.actions}>
        <Button mode="outlined" size="large" full href="/s/my">
          마이에서 보기
        </Button>
        <Link className={s.more} href="/s">
          지도로 돌아가기
        </Link>
      </div>
    </CitizenPage>
  );
}
