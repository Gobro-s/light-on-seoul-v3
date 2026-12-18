"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { won } from "@/entities/bonseon/data";
import { useLive } from "@/shared/demo/live";
import { Button, Stepper, TextField } from "@/shared/ui";
import { CitizenPage, Qty, Thumb } from "./parts";
import { finishGuestPayment, prepareGuestPayment, type PaidOrder } from "./api/orders";
import { TossWidget, type TossWidgetHandle } from "@/features/payment/ui/TossWidget";
import { savePayToken, useTossReturn } from "@/features/payment/lib/token";
import { ShipSteps } from "./ShipSteps";
import { cartLines, clearCart, maxQty, setCartQty, useCart } from "./store";
import s from "./s.module.css";

const STEPS = ["장바구니", "주문 정보", "주문 완료"] as const;
const TEST_PAY = "토스페이먼츠 테스트 결제입니다.\n카드 정보를 넣어도 실제로 돈이 빠지지 않습니다.";
const kindLabel = { work: "작품", goods: "굿즈" } as const;

/** 장바구니·주문 정보·주문 완료가 같이 쓰는 틀: PC에서 가운데 1080px 단, 단계 표시는 560px */
function Flow({ current, children }: { current: number; children: ReactNode }) {
  return (
    <div className={s.flow}>
      <div className={s.flowSteps}>
        <Stepper steps={STEPS} current={current} />
      </div>
      {children}
    </div>
  );
}

/** 장바구니(이 기기에 저장) */
export function CartScreen() {
  const cart = useCart();
  const live = useLive();
  const lines = cartLines(cart ?? []);
  const total = lines.reduce((n, l) => n + l.price * l.qty, 0);

  return (
    <CitizenPage title="장바구니" tab="구매" back>
      <Flow current={0}>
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
                <Thumb src={l.image} size="list" />
                <div className={s.rowText}>
                  <span>{kindLabel[l.kind]}</span>
                  <b>{l.name}</b>
                  <span className={s.unitPrice}>개당 {won(l.price)}</span>
                </div>
                <Qty value={l.qty} max={live ? maxQty(l.id, live.orders) : l.qty} onChange={(n) => setCartQty(l.id, n)} />
                <b className={s.lineTotal}>{won(l.price * l.qty)}</b>
                <Button mode="text" size="small" onClick={() => setCartQty(l.id, 0)} aria-label={`${l.name} 삭제`}>
                  삭제
                </Button>
              </li>
            ))}
          </ul>
          <aside className={s.summary} aria-labelledby="sum">
            <h2 id="sum" className={s.h3}>
              주문 금액
            </h2>
            <div className={s.summaryLine}>
              <span>상품 {lines.reduce((n, l) => n + l.qty, 0)}개</span>
              <b>{won(total)}</b>
            </div>
            <div className={s.priceRow}>
              <span className={s.body}>합계</span>
              <b className={s.price}>{won(total)}</b>
            </div>
            <Button size="large" full href="/s/checkout" aria-disabled={!lines.length}>
              {lines.length}건 주문하기
            </Button>
          </aside>
        </div>
      )}
      </Flow>
    </CitizenPage>
  );
}

/** 결제: 가입 없이 이름·연락처·주소 → 토스 결제창(테스트) → /s/checkout/success에서 승인·저장 → 주문 완료 */
export function CheckoutScreen() {
  const cart = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; address?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const toss = useRef<TossWidgetHandle>(null);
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
      const r = await prepareGuestPayment({ name, phone, address, items: lines.map((l) => ({ id: l.id, qty: l.qty })) });
      if (!r.ok) {
        setErrors({ [r.field ?? "form"]: r.error });
        return;
      }
      savePayToken(r.value.orderId, r.value.token);
      // 토스 결제창으로 넘어간다. 장바구니는 승인되면 완료 화면에서 비운다
      await toss.current?.pay({ ...r.value, successPath: "/s/checkout/success", failPath: "/s/checkout/fail" });
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : "결제하지 못했습니다. 다시 눌러 주십시오." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <CitizenPage title="주문 정보" tab="구매" back>
      <Flow current={1}>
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
                  배송 정보
                </h2>
                <Button type="button" mode="outlined" size="small" onClick={fillDemo}>
                  시연용 정보 넣기
                </Button>
              </div>
              <div className={s.fields}>
                  <TextField label="받는 분" placeholder="예: 홍길동" autoComplete="name" maxLength={20} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
                  <TextField
                    label="연락처"
                    placeholder="예: 010-1234-5678"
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
                    placeholder="예: 서울 도봉구 도봉로150다길 12, 101호"
                    autoComplete="street-address"
                    maxLength={200}
                    value={address}
                    error={errors.address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
              </div>
            </section>
            <section className={s.card} aria-labelledby="payway">
              <h2 id="payway" className={s.h3}>
                결제 수단
              </h2>
              <p className={`${s.notice} ${s.lines}`}>{TEST_PAY}</p>
              <TossWidget ref={toss} amount={total} />
            </section>
          </div>

          <aside className={s.summary} aria-labelledby="sum">
            <h2 id="sum" className={s.h3}>
              주문 내역
            </h2>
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
      </Flow>
    </CitizenPage>
  );
}

/** 주문 완료. 결제 승인 화면(/s/checkout/success)이 부른다 */
export function OrderDone({ order }: { order: PaidOrder }) {
  const lines = cartLines(order.items);
  return (
    <CitizenPage title="주문 완료" tab="구매">
      <Flow current={2}>
      <section className={s.card} aria-labelledby="done">
        <div className={s.titleBlock}>
          <h2 id="done" className={s.h2}>
            주문을 받았습니다
          </h2>
        </div>
        <dl className={s.facts}>
          <div>
            <dt>주문번호</dt>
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
          {order.paid && (
            <div>
              <dt>결제 수단</dt>
              <dd>{order.paid.method} (토스페이먼츠 테스트)</dd>
            </div>
          )}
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
        {order.paid?.receiptUrl ? (
          <a className={s.more} href={order.paid.receiptUrl} target="_blank" rel="noopener">
            결제 영수증 보기
          </a>
        ) : (
          <p className={`${s.caption} ${s.lines}`}>{TEST_PAY}</p>
        )}
      </section>
      <div className={s.actions}>
        <Button mode="outlined" size="large" full href={`/s/my?code=${encodeURIComponent(order.code)}`}>
          마이에서 보기
        </Button>
        <Link className={s.more} href="/s">
          지도로 돌아가기
        </Link>
      </div>
      </Flow>
    </CitizenPage>
  );
}

/** 토스 결제창에서 돌아온 뒤: 승인하고 저장하는 동안 기다림 → 주문 완료, 실패면 이유와 다시 하기 */
export function CheckoutReturn({ failed = false }: { failed?: boolean }) {
  const result = useTossReturn(failed ? null : finishGuestPayment);
  useEffect(() => {
    if (result?.ok) clearCart();
  }, [result]);
  if (result?.ok) return <OrderDone order={result.value} />;
  return (
    <CitizenPage title="결제" tab="구매" back>
      <Flow current={1}>
      <section className={s.card} aria-live="polite">
        {result ? (
          <>
            <h2 className={s.h3}>결제하지 못했습니다</h2>
            <p className={s.body} role="alert">{result.error}</p>
            <Button size="large" full href="/s/checkout">
              주문 정보로 돌아가기
            </Button>
          </>
        ) : (
          <p className={s.body}>결제를 확인하고 있습니다.</p>
        )}
      </section>
      </Flow>
    </CitizenPage>
  );
}
