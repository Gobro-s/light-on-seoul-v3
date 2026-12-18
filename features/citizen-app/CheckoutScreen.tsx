"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { COMMISSION, won, type Order } from "@/entities/bonseon/data";
import { sendLive, useLive } from "@/shared/demo/live";
import { Button, Stepper, Tag, TextField } from "@/shared/ui";
import { CitizenPage, Qty, Thumb } from "./parts";
import {
  cartLines,
  clearCart,
  maskName,
  maskPhone,
  maxQty,
  rememberOrder,
  setCartQty,
  setSession,
  useCart,
  useSession,
} from "./store";
import { itemImage } from "./images";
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
          <Button mode="outlined" href="/citizen/market">
            굿즈와 작품 보러 가기
          </Button>
        </div>
      ) : (
        <div className={s.checkout}>
          <ul className={s.cartList}>
            {lines.map((l) => (
              <li key={l.id} className={s.cartLine}>
                <Thumb src={itemImage(l.id)} size={72} />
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
            <Button size="large" full href="/citizen/checkout" aria-disabled={!lines.length}>
              주문하기
            </Button>
          </aside>
        </div>
      )}
    </CitizenPage>
  );
}

/** 결제: 비회원이면 이름·연락처만, 카드 번호 칸 없음. 결제하면 order 이벤트 → 주문 완료 */
export function CheckoutScreen() {
  const cart = useCart();
  const session = useSession();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const lines = cartLines(cart ?? []);
  const total = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const member = session?.mode === "member";

  async function pay(e: FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    const next = member
      ? {}
      : {
          name: name.trim() ? undefined : "주문자 이름을 적어 주십시오.",
          phone: /^01\d{8,9}$/.test(digits) ? undefined : "010으로 시작하는 휴대폰 번호를 적어 주십시오.",
        };
    setErrors(next);
    if (next.name || next.phone) return;

    setBusy(true);
    const buyer: Order["buyer"] = member ? { mode: "member", name: "시연 회원" } : { mode: "guest", name: maskName(name), phone: maskPhone(digits) };
    try {
      const state = await sendLive({ type: "order", buyer, items: lines.map((l) => ({ id: l.id, qty: l.qty, price: l.price })) });
      const order = state.orders.findLast((o) => o.buyer.name === buyer.name && o.total === total) ?? state.orders.at(-1)!;
      rememberOrder(order.id);
      if (!session) setSession({ mode: "guest" });
      clearCart();
      setDone(order);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "결제하지 못했습니다. 다시 눌러 주십시오." });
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
          <Button mode="outlined" href="/citizen/market">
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
                <Tag tone="accent">{member ? "회원" : "비회원"}</Tag>
              </div>
              {member ? (
                <p className={s.body}>회원 정보로 주문합니다.</p>
              ) : (
                <>
                  <p className={`${s.caption} ${s.lines}`}>{"가입 없이 주문합니다.\n이름과 연락처는 주문 확인에만 씁니다."}</p>
                  <TextField label="이름" hint="예: 홍길동" autoComplete="name" maxLength={20} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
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
                </>
              )}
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

function OrderDone({ order }: { order: Order }) {
  const lines = cartLines(order.items);
  return (
    <CitizenPage title="주문 완료" tab="구매">
      <Stepper steps={STEPS} current={2} />
      <section className={s.card} aria-labelledby="done">
        <div className={s.titleBlock}>
          <h2 id="done" className={s.h2}>
            주문을 받았습니다
          </h2>
          <p className={s.sub}>마이에서 이 기기의 주문을 다시 볼 수 있습니다.</p>
        </div>
        <dl className={s.facts}>
          <div>
            <dt>주문 번호</dt>
            <dd>{order.id}</dd>
          </div>
          <div>
            <dt>결제 금액</dt>
            <dd>{won(order.total)}</dd>
          </div>
        </dl>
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
        <Button mode="outlined" size="large" full href="/citizen/my">
          마이에서 보기
        </Button>
        <Link className={s.more} href="/citizen">
          지도로 돌아가기
        </Link>
      </div>
    </CitizenPage>
  );
}
