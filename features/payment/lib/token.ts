"use client";
// 결제 준비표를 결제창에 다녀오는 동안 이 탭에 맡겨 둔다(sessionStorage). 돌아오면 꺼내 서버에 승인을 맡긴다.
import { useEffect, useState } from "react";

const key = (orderId: string) => `los-pay:${orderId}`;
/** 같은 결제를 두 번 승인하러 가지 않게(개발 모드는 effect를 두 번 돌린다) 진행 중인 요청을 나눠 쓴다 */
const inflight = new Map<string, Promise<unknown>>();

export function savePayToken(orderId: string, token: string) {
  sessionStorage.setItem(key(orderId), token);
}

type Finish<T> = (input: { token: string; paymentKey: string; orderId: string; amount: number }) => Promise<{ ok: true; value: T } | { ok: false; error: string }>;
export type PayReturn<T> = { ok: true; value: T } | { ok: false; error: string } | null;

/** 토스 successUrl(?paymentKey&orderId&amount) 또는 failUrl(?code&message)에서 결과를 만든다. 확인 중이면 null */
export function useTossReturn<T>(finish: Finish<T> | null): PayReturn<T> {
  const [result, setResult] = useState<PayReturn<T>>(null);
  useEffect(() => {
    let gone = false;
    const q = new URLSearchParams(window.location.search);
    const run = async (): Promise<PayReturn<T>> => {
      if (!finish) {
        // 실패 주소: 고객이 결제창을 닫았으면 PAY_PROCESS_CANCELED
        return { ok: false, error: q.get("code") === "PAY_PROCESS_CANCELED" ? "결제를 취소했습니다." : q.get("message") || "결제하지 못했습니다." };
      }
      const orderId = q.get("orderId") ?? "";
      const token = sessionStorage.getItem(key(orderId));
      if (!token) return { ok: false, error: "결제 정보를 찾지 못했습니다. 결제한 탭에서 다시 열어 주십시오." };
      const job = inflight.get(orderId) ?? finish({ token, orderId, paymentKey: q.get("paymentKey") ?? "", amount: Number(q.get("amount")) });
      inflight.set(orderId, job);
      return job as Promise<PayReturn<T>>;
    };
    run()
      .catch(() => ({ ok: false as const, error: "결제를 확인하지 못했습니다. 잠시 뒤 다시 열어 주십시오." }))
      .then((r) => !gone && setResult(r));
    return () => {
      gone = true;
    };
  }, [finish]);
  return result;
}
