"use client";

import { useRouter } from "next/navigation";
import { won } from "@/entities/bonseon/data";
import { useLive } from "@/shared/demo/live";
import { Button, Tag } from "@/shared/ui";
import { CitizenPage } from "./parts";
import { cartLines, setSession, useMyOrderIds, useSession } from "./store";
import s from "./citizen.module.css";

const modeText = {
  guest: ["비회원", "비회원으로 이용 중입니다", "비회원 주문은 이 기기에서만 다시 볼 수 있습니다."],
  member: ["회원", "회원으로 로그인했습니다", "시연 화면이라 회원 주문도 이 기기 기록으로 보여 줍니다."],
} as const;

/** 마이: 입장 상태, 이 기기에서 한 주문, 처음 화면으로 */
export function MyScreen() {
  const router = useRouter();
  const session = useSession();
  const ids = useMyOrderIds();
  const live = useLive();
  const mine = live && ids ? live.orders.filter((o) => ids.includes(o.id)).reverse() : null;
  const [tag, title, text] = session ? modeText[session.mode] : ["입장 전", "아직 입장하지 않았습니다", "입장하면 이 기기에 기억합니다."];

  return (
    <CitizenPage title="마이" tab="마이">
      <section className={s.card} aria-labelledby="me">
        <div className={s.cardHead}>
          <h2 id="me" className={s.h3}>
            {session === undefined ? "확인하는 중" : title}
          </h2>
          {session !== undefined && <Tag tone="accent">{tag}</Tag>}
        </div>
        <p className={s.caption}>{text}</p>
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
              <li key={o.id} className={s.card}>
                <div className={s.priceRow}>
                  <b className={s.body}>{o.id}</b>
                  <span className={s.caption}>{o.at}</span>
                </div>
                <ul className={s.rows}>
                  {cartLines(o.items).map((l) => (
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
                  <b className={s.body}>{won(o.total)}</b>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className={s.actions}>
        <Button
          mode="outlined"
          size="large"
          full
          onClick={() => {
            setSession(null);
            router.push("/citizen/login");
          }}
        >
          입장 방식 바꾸기
        </Button>
        <Button mode="neutral" size="large" full href="/">
          처음 화면으로
        </Button>
      </div>
    </CitizenPage>
  );
}
