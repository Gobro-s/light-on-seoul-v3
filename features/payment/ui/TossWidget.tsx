"use client";
// 토스페이먼츠 결제위젯(결제 수단 고르기 + 약관). 금액은 서버가 정한 값으로 맞춘 뒤 결제창을 연다.
// 결제가 끝나면 토스가 successUrl?paymentKey&orderId&amount, 실패하면 failUrl?code&message로 보낸다.
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from "react";

type Widgets = {
  setAmount(a: { currency: "KRW"; value: number }): Promise<void>;
  renderPaymentMethods(o: { selector: string; variantKey: string }): Promise<unknown>;
  renderAgreement(o: { selector: string; variantKey: string }): Promise<unknown>;
  requestPayment(o: { orderId: string; orderName: string; successUrl: string; failUrl: string; customerName?: string; customerMobilePhone?: string }): Promise<void>;
};
type TossGlobal = ((clientKey: string) => { widgets(o: { customerKey: string }): Widgets }) & { ANONYMOUS: string };

const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY?.trim();
let sdk: Promise<TossGlobal> | undefined;

function loadSdk() {
  const win = window as Window & { TossPayments?: TossGlobal };
  sdk ??= new Promise<TossGlobal>((resolve, reject) => {
    if (win.TossPayments) return resolve(win.TossPayments);
    const script = document.createElement("script");
    script.src = "https://js.tosspayments.com/v2/standard";
    script.async = true;
    script.onload = () => (win.TossPayments ? resolve(win.TossPayments) : reject(new Error("결제 모듈을 불러오지 못했습니다.")));
    script.onerror = () => {
      sdk = undefined;
      reject(new Error("결제 모듈을 불러오지 못했습니다. 연결을 확인해 주십시오."));
    };
    document.head.appendChild(script);
  });
  return sdk;
}

export type TossRequest = { orderId: string; orderName: string; amount: number; successPath: string; failPath: string; customerName?: string; phone?: string };
export type TossWidgetHandle = { pay(r: TossRequest): Promise<void> };

/** 결제 수단·약관 칸. ref.pay()로 결제창을 연다. amount는 화면에 먼저 보일 금액 */
export const TossWidget = forwardRef<TossWidgetHandle, { amount: number; onError?: (message: string) => void }>(function TossWidget({ amount, onError }, ref) {
  const id = useId().replace(/:/g, "");
  const widgets = useRef<Widgets | null>(null);
  const [error, setError] = useState(clientKey ? "" : "결제 설정이 없습니다(NEXT_PUBLIC_TOSS_CLIENT_KEY).");
  const report = useRef(onError);
  report.current = onError;

  useEffect(() => {
    if (!clientKey) return;
    let gone = false;
    loadSdk()
      .then(async (Toss) => {
        if (gone) return;
        // 가입 없이 사는 구매라 구매자 키는 ANONYMOUS(비회원)
        const w = Toss(clientKey).widgets({ customerKey: Toss.ANONYMOUS });
        await w.setAmount({ currency: "KRW", value: amount });
        await Promise.all([
          w.renderPaymentMethods({ selector: `#pm-${id}`, variantKey: "DEFAULT" }),
          w.renderAgreement({ selector: `#ag-${id}`, variantKey: "AGREEMENT" }),
        ]);
        if (!gone) widgets.current = w;
      })
      .catch((e: Error) => !gone && setError(e.message));
    return () => {
      gone = true;
      widgets.current = null;
    };
    // 금액이 바뀌면 아래 effect가 setAmount로 맞춘다. 위젯은 한 번만 그린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    widgets.current?.setAmount({ currency: "KRW", value: amount }).catch(() => {});
  }, [amount]);

  useImperativeHandle(ref, () => ({
    async pay(r) {
      const w = widgets.current;
      if (!w) throw new Error(error || "결제 수단을 불러오는 중입니다. 잠시 뒤 다시 눌러 주십시오.");
      await w.setAmount({ currency: "KRW", value: r.amount }); // 서버가 정한 금액
      const origin = window.location.origin;
      await w.requestPayment({
        orderId: r.orderId,
        orderName: r.orderName.slice(0, 100),
        successUrl: origin + r.successPath,
        failUrl: origin + r.failPath,
        customerName: r.customerName,
        customerMobilePhone: r.phone?.replace(/\D/g, "") || undefined,
      });
    },
  }), [error]);

  useEffect(() => {
    if (error) report.current?.(error);
  }, [error]);

  return (
    <div>
      <div id={`pm-${id}`} />
      <div id={`ag-${id}`} />
      {error && <p role="alert">{error}</p>}
    </div>
  );
});
