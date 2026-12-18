// 토스페이먼츠 결제 승인과 결제 준비표(서명). 서버에서만 쓴다(비밀 키).
// 결제 전에 서버가 금액·내용을 정해 서명한 준비표를 화면에 주고, 결제가 끝나 돌아오면 서명과 금액을 다시 확인한 뒤 승인한다.
// 그래서 결제 대기 표 없이도 화면이 금액이나 내용을 바꿔 보낼 수 없다.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const SECRET = process.env.TOSS_SECRET_KEY?.trim();
const TTL_MS = 30 * 60 * 1000; // 결제창에서 30분 안에 돌아와야 한다

export type Draft<T> = { orderId: string; amount: number; payload: T; exp: number };
export type Paid = { method: string; approvedAt: string; receiptUrl: string | null };

/** 토스 주문번호 규칙: 영문·숫자·-·_·= 10~64자 */
export const tossOrderId = (prefix: string) => `${prefix}-${randomBytes(6).toString("hex").toUpperCase()}`;

const mac = (body: string) => createHmac("sha256", SECRET!).update(body).digest("base64url");

export function signDraft<T>(draft: Omit<Draft<T>, "exp">): string {
  if (!SECRET) throw new Error("결제 설정이 없습니다(TOSS_SECRET_KEY).");
  const body = Buffer.from(JSON.stringify({ ...draft, exp: Date.now() + TTL_MS })).toString("base64url");
  return `${body}.${mac(body)}`;
}

/** 준비표 서명·만료·주문번호·금액을 확인한다. 틀리면 이유를 던진다 */
export function openDraft<T>(token: string, orderId: string, amount: number): Draft<T> {
  if (!SECRET) throw new Error("결제 설정이 없습니다(TOSS_SECRET_KEY).");
  const [body, sig] = String(token).split(".");
  const want = Buffer.from(mac(body ?? ""));
  if (!body || !sig || want.length !== Buffer.from(sig).length || !timingSafeEqual(want, Buffer.from(sig))) throw new Error("결제 정보가 올바르지 않습니다.");
  const draft = JSON.parse(Buffer.from(body, "base64url").toString()) as Draft<T>;
  if (draft.exp < Date.now()) throw new Error("결제 시간이 지났습니다. 처음부터 다시 해 주십시오.");
  if (draft.orderId !== orderId || draft.amount !== Number(amount)) throw new Error("결제 금액이 주문과 다릅니다.");
  return draft;
}

/** 결제 승인(POST /v1/payments/confirm). 결제창 인증 뒤 10분 안에 불러야 한다 */
export async function confirmPayment(paymentKey: string, orderId: string, amount: number): Promise<Paid> {
  const res = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${SECRET}:`).toString("base64")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ paymentKey: String(paymentKey).slice(0, 200), orderId, amount }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status !== "DONE") {
    console.warn("토스 결제 승인 실패", data.code, data.message);
    throw new Error(data.message ? `결제를 승인하지 못했습니다. ${data.message}` : "결제를 승인하지 못했습니다.");
  }
  return { method: data.method ?? "카드", approvedAt: data.approvedAt ?? new Date().toISOString(), receiptUrl: data.receipt?.url ?? null };
}
