import { Stepper } from "@/shared/ui";
import type { ShipStatus } from "./api/orders";
import s from "./citizen.module.css";

const STEPS = ["결제완료", "배송준비", "배송중", "배송완료"] as const satisfies readonly ShipStatus[];

/** 배송 현황 네 단계와 송장 번호 */
export function ShipSteps({ status, tracking }: { status: ShipStatus; tracking: string | null }) {
  return (
    <section aria-label="배송 현황">
      <Stepper steps={STEPS} current={STEPS.indexOf(status)} />
      {tracking && <p className={s.caption}>송장: {tracking}</p>}
    </section>
  );
}
