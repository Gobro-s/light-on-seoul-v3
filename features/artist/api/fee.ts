"use server";
// 공모 참가비 결제(토스페이먼츠 테스트). 운영사 심사를 통과한 접수만, 금액은 서버가 정한다.
import { applications, artists, FEE, feeDue, nextQuarter } from "@/entities/bonseon/data";
import { applyLive, liveState, type LiveState } from "@/shared/demo/live-server";
import { confirmPayment, openDraft, signDraft, tossOrderId, type Draft } from "@/features/payment/api/toss";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };
type Payload = { applicationId: string };
export type FeeStart = { orderId: string; amount: number; orderName: string; token: string };
export type FeePaid = { applicationId: string; amount: number; method: string; receiptUrl: string | null };

/** 그 접수가 낼 참가비. 시연 중 낸 접수는 낼 때 정한 값, data.ts 접수는 그 작가의 다음 분기 기준 */
function feeOf(live: LiveState, id: string): number | null {
  const sent = live.applications.find((a) => a.id === id);
  if (sent) return sent.fee;
  const seed = applications.find((a) => a.id === id);
  if (!seed) return null;
  const artist = artists.find((a) => a.name === seed.name);
  return artist ? feeDue({ ...artist, quarters: artist.quarters + 1 }) : FEE;
}

// shortcut: 접수 주인을 확인하지 않는다(시연은 심사위원이 모든 계정으로 들어감). 실제 운영이면 로그인한 작가의 접수인지 본다
export async function prepareFeePayment(applicationId: string): Promise<Result<FeeStart>> {
  const id = String(applicationId ?? "").slice(0, 10);
  const live = await liveState();
  if (live.decisions[id] !== "pass") return { ok: false, error: "심사를 통과한 접수만 참가비를 냅니다." };
  if (live.feesPaid?.[id]) return { ok: false, error: "이미 참가비를 냈습니다." };
  const amount = feeOf(live, id);
  if (!amount) return { ok: false, error: "이 접수는 낼 참가비가 없습니다." };
  try {
    const orderId = tossOrderId(`FEE-${id}`);
    const token = signDraft<Payload>({ orderId, amount, payload: { applicationId: id } });
    return { ok: true, value: { orderId, amount, orderName: `${nextQuarter.label} 공모 참가비`, token } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "결제를 준비하지 못했습니다." };
  }
}

export async function finishFeePayment(input: { token: string; paymentKey: string; orderId: string; amount: number }): Promise<Result<FeePaid>> {
  let draft: Draft<Payload>;
  try {
    draft = openDraft<Payload>(input.token, String(input.orderId), Number(input.amount));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "결제 정보를 확인하지 못했습니다." };
  }
  const id = draft.payload.applicationId;
  const done = (await liveState()).feesPaid?.[id];
  // 완료 화면을 새로 고치면 다시 온다. 이미 적었으면 그대로 돌려준다
  if (done) return { ok: true, value: { applicationId: id, amount: done.amount, method: done.method, receiptUrl: null } };
  try {
    const paid = await confirmPayment(String(input.paymentKey), draft.orderId, draft.amount);
    await applyLive({ type: "feePaid", applicationId: id, amount: draft.amount, method: paid.method });
    return { ok: true, value: { applicationId: id, amount: draft.amount, method: paid.method, receiptUrl: paid.receiptUrl } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "참가비 결제를 끝내지 못했습니다." };
  }
}
