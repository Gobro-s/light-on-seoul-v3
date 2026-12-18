"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { alleyById, nextQuarter, won } from "@/entities/bonseon/data";
import { Button, look } from "@/shared/ui";
import { TossWidget, type TossWidgetHandle } from "@/features/payment/ui/TossWidget";
import { savePayToken, useTossReturn } from "@/features/payment/lib/token";
import { finishFeePayment, prepareFeePayment } from "../api/fee";
import { applicationsOf, ownerOf } from "../model";
import { ArtistShell } from "./Shell";
import { Row } from "./parts";

const TEST_PAY = "토스페이먼츠 테스트 결제입니다. 카드 정보를 넣어도 실제로 돈이 빠지지 않습니다.";
const noop = () => () => {};
const appParam = () => new URLSearchParams(location.search).get("app");

/** 공모에 선정된 작가가 참가비를 내는 화면(/artist/fee?app=접수ID). 내면 계약이 끝난다 */
export function FeePay() {
  const id = useSyncExternalStore(noop, appParam, () => null);
  const toss = useRef<TossWidgetHandle>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return (
    <ArtistShell title="참가비 내기" active="홈">
      {({ artist, live }) => {
        const app = applicationsOf(artist, ownerOf(artist), live).find((p) => p.id === id);
        if (!app || app.status !== "통과" || !app.fee)
          return <p className={look.body}>낼 참가비가 없습니다. 심사를 통과한 신청만 참가비를 냅니다.</p>;
        if (app.paid)
          return (
            <section className={look.card}>
              <h2 className={look.h3}>참가비를 냈습니다</h2>
              <p className={look.body}>계약이 끝났습니다. 전시는 {nextQuarter.start}에 시작합니다.</p>
              <Button mode="outlined" href="/artist">홈으로</Button>
            </section>
          );

        async function pay() {
          setBusy(true);
          setError("");
          try {
            const r = await prepareFeePayment(app!.id);
            if (!r.ok) return setError(r.error);
            savePayToken(r.value.orderId, r.value.token);
            await toss.current?.pay({ ...r.value, customerName: artist.name, successPath: "/artist/fee/success", failPath: "/artist/fee/fail" });
          } catch (e) {
            setError(e instanceof Error ? e.message : "결제하지 못했습니다. 다시 눌러 주십시오.");
          } finally {
            setBusy(false);
          }
        }

        return (
          <>
            <section className={look.card} aria-label="참가비">
              <h2 className={look.h3}>{nextQuarter.label} 공모 참가비</h2>
              <dl className={look.facts}>
                <Row k="신청" v={app.title ?? (app.alleyId ? alleyById(app.alleyId)?.name ?? "전시" : "굿즈")} />
                <Row k="낼 금액" v={won(app.fee)} />
              </dl>
              <p className={look.notice}>{TEST_PAY}</p>
            </section>
            <section className={look.card} aria-label="결제 수단">
              <TossWidget ref={toss} amount={app.fee} />
              {error && <p role="alert">{error}</p>}
              <Button size="large" full disabled={busy} onClick={pay}>
                {busy ? "결제하는 중" : `${won(app.fee)} 결제하기`}
              </Button>
            </section>
          </>
        );
      }}
    </ArtistShell>
  );
}

/** 토스 결제창에서 돌아오는 화면 */
export function FeeReturn({ failed = false }: { failed?: boolean }) {
  const result = useTossReturn(failed ? null : finishFeePayment);
  return (
    <ArtistShell title="참가비 내기" active="홈">
      {() => (
        <section className={look.card} aria-live="polite">
          {!result ? (
            <p className={look.body}>결제를 확인하고 있습니다.</p>
          ) : result.ok ? (
            <>
              <h2 className={look.h3}>참가비를 냈습니다</h2>
              <dl className={look.facts}>
                <Row k="결제 금액" v={won(result.value.amount)} />
                <Row k="결제 수단" v={`${result.value.method} (토스페이먼츠 테스트)`} />
              </dl>
              {result.value.receiptUrl && (
                <a href={result.value.receiptUrl} target="_blank" rel="noopener">결제 영수증 보기</a>
              )}
              <p className={look.body}>계약이 끝났습니다. 전시는 {nextQuarter.start}에 시작합니다.</p>
              <Button href="/artist">홈으로</Button>
            </>
          ) : (
            <>
              <h2 className={look.h3}>결제하지 못했습니다</h2>
              <p className={look.body} role="alert">{result.error}</p>
              <Button href="/artist">홈으로</Button>
            </>
          )}
        </section>
      )}
    </ArtistShell>
  );
}
