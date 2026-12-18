"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  alleyById,
  goods,
  trackLabel,
  won,
} from "@/entities/bonseon/data";
import { getDeviceId, recordVisit } from "@/entities/visit";
import { deviceKey, sendLive, themeOf, useLive } from "@/shared/demo/live";
import { lastScan, scanTime } from "@/shared/demo/scan";
import { Button, CouponTicket, Icon, Tag } from "@/shared/ui";
import type { QrView } from "./api/qr";
import { ArtistProfile, CitizenPage, Thumb } from "./parts";
import { addToCart, distanceText, editionSize, maxQty, orderNote, useShopOrder } from "./store";
import s from "./s.module.css";
import { useMyPosition } from "./store"; // 쿠폰 연출이 위치 승인 창을 기다릴 때만 쓴다

/** 바닥 작품 QR이 여는 페이지: 작품·작가(포트폴리오) → 작품 설명 → 방문 확인 쿠폰 → 쿠폰 쓰는 가게 → 구매 */
// 데이터는 서버(api/qr.ts)가 팀 DB에서, 없으면 시연 데이터에서 만들어 넘긴다.
export function WorkScreen({ view }: { view: QrView }) {
  const router = useRouter();
  const live = useLive();
  const { rows: nearShops, located } = useShopOrder(view.shops);
  const { work, artist, alley, device } = view;
  const image = work.image;
  const original = image.startsWith("/s/art/nature/"); // 원화는 네모 그림 그대로, 옛 고보 그림은 둥글게
  const place = alleyById(alley.id) ?? alley;
  const themeLabel = place.tag ? `${place.tag} 테마` : place.name;
  const neighbors = view.sameAlley.filter((w) => w.id !== work.id && w.deviceId === work.deviceId);
  const more = view.sameAlley.filter((w) => w.id !== work.id && w.deviceId !== work.deviceId).slice(0, 6 - neighbors.length);
  const size = editionSize(work);
  const left = live ? maxQty(work.id, live.orders) : null;

  function buy() {
    addToCart(work.id, 1, left ?? 1);
    router.push("/s/cart");
  }

  return (
    <CitizenPage title="바닥 작품" tab="작품">
      <div className={`${s.workLayout} ${s.workDetail}`}>
        <div className={s.workArt}>
          <figure className={s.gobo}>
            <span className={s.goboStage}>
              <span className={s.goboLight}>
                <Thumb src={image} alt={`${work.title}, ${artist.name}`} round={!original} priority />
              </span>
            </span>
          </figure>
          <Suspense fallback={null}>
            <ScanNote workId={work.id} surfaceId={view.surfaceId} />
          </Suspense>
        </div>

        <div className={s.workInfo}>
          <h2 className={s.h2}>{themeLabel} 작품</h2>

          <section className={s.card} aria-labelledby="artist">
            <div className={s.cardHead}>
              <h3 id="artist" className={s.h3}>
                작가
              </h3>
              {artist.track && <Tag tone="inverse">{trackLabel[artist.track]}</Tag>}
            </div>
            <ArtistProfile name={artist.name}>
              <p className={s.caption}>&quot;{work.title}&quot;</p>
            </ArtistProfile>
            <dl className={s.facts}>
              <div>
                <dt>이번 분기 QR</dt>
                <dd>{work.scans}회</dd>
              </div>
              <div>
                <dt>전시 골목</dt>
                <dd>{themeLabel}</dd>
              </div>
            </dl>
            {view.portfolioUrl ? (
              <a className={s.more} href={view.portfolioUrl} target="_blank" rel="noopener">
                포트폴리오 보기 <Icon name="다음" size={18} />
              </a>
            ) : (
              <Link className={s.more} href={`/s/artists/${artist.id}`}>
                포트폴리오 보기 <Icon name="다음" size={18} />
              </Link>
            )}
          </section>

          <section className={s.card} aria-labelledby="about">
            <h3 id="about" className={s.h3}>
              작품 설명
            </h3>
            {/* 팀 DB 설명 글에 「」가 남아 있어 줄 맨 앞 「의 빈칸만큼 제목과 열이 어긋난다. #43처럼 큰따옴표로 보여 준다 */}
            <p className={`${s.body} ${s.lines}`}>{(live?.workEdits[work.id] ?? work.description).replace(/[「」]/g, '"').replaceAll(". ", ".\n")}</p>
          </section>

          <section className={s.card} aria-labelledby="place">
            <div className={s.cardHead}>
              <h3 id="place" className={s.h3}>
                전시 자리
              </h3>
              <Link className={s.more} href={`/s#${alley.id}`}>
                지도에서 보기
              </Link>
            </div>
            <p className={s.body}>테마 &quot;{themeOf(place, live)}&quot;</p>
            <dl className={s.facts}>
              <div>
                <dt>{place.dong}</dt>
                <dd>{place.name}</dd>
              </div>
            </dl>
          </section>

          <Suspense fallback={null}>
            <VisitCoupon qrKey={device.id} where={`${alley.name} · ${work.title}`} />
          </Suspense>

          <section className={s.card} aria-labelledby="coupon-shops">
            <h3 id="coupon-shops" className={s.h3}>
              이 쿠폰을 쓸 수 있는 가게
            </h3>
            <p className={s.caption}>{`${alley.name} 참여 가게입니다. ${orderNote(located)}`}</p>
            <dl className={s.facts}>
              {nearShops.slice(0, 4).map(({ shop: sh, open, m }) => (
                <div key={sh.id}>
                  <dt>
                    {sh.name} · {open === null ? sh.category : open ? "영업 중" : "지금 닫음"}
                    {m !== null && ` · ${distanceText(m)}`}
                  </dt>
                  <dd>{sh.discount}</dd>
                </div>
              ))}
            </dl>
            {view.shops.length > 4 && (
              <Link className={s.more} href="/s/shops">
                가게 {view.shops.length}곳 모두 보기
              </Link>
            )}
          </section>

          <section className={s.card} aria-labelledby="buy">
            <h3 id="buy" className={s.h3}>
              작품 구매
            </h3>
            {work.price === 0 ? (
              <>
                <Tag tone="muted">판매하지 않는 작품</Tag>
                <p className={`${s.caption} ${s.lines}`}>{"작가가 전시만 하기로 한 작품입니다.\n아래 골목 굿즈는 살 수 있습니다."}</p>
              </>
            ) : (
              <>
                <b className={s.workPrice}>{won(work.price)}</b>
                <Button size="large" full disabled={left === 0} onClick={buy}>
                  {left === 0 ? "판매 완료" : "구매하기"}
                </Button>
                <p className={s.caption}>
                  {left === null ? work.edition : left > 0 ? (size > 1 ? `${size}점 중 ${left}점 남음` : "원화 1점 남음") : "판매 완료"}
                </p>
              </>
            )}
          </section>

          <section aria-labelledby="goods">
            <div className={s.cardHead}>
              <h3 id="goods" className={s.h3}>
                골목 굿즈
              </h3>
            </div>
            <div className={s.goodsPair}>
              {goods.slice(0, 2).map((g) => (
                <Link key={g.id} href={`/s/market/${g.id}`} className={s.tile}>
                  <Thumb src={g.image} />
                  <b>{g.name}</b>
                  <span>{won(g.price)}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section aria-labelledby="same">
        <div className={s.cardHead}>
          <h3 id="same" className={s.h3}>
            같은 골목 작품
          </h3>
        </div>
        <div className={s.strip}>
          {[...neighbors, ...more].map((w) => (
            <Link key={w.id} href={`/s/${w.id}?from=app`} className={s.tile}>
              <Thumb src={w.image} />
              <b>{w.title}</b>
              <span>{w.artistName}</span>
            </Link>
          ))}
        </div>
      </section>
    </CitizenPage>
  );
}

/** 바닥 QR로 들어왔을 때만 스캔을 센다(앱 안 링크는 ?from=app). 같은 폰 하루 1회는 서버가 거른다 */
/** 방문 확인 쿠폰. QR로 열면 오늘 처음 찍은 시각을, 앱 안에서 열면 오늘 찍은 기록이 있을 때만 보인다 */
function VisitCoupon({ qrKey, where }: { qrKey: string; where: string }) {
  const fromApp = useSearchParams().get("from") === "app";
  return <VisitCouponContent key={`${qrKey}:${where}:${fromApp}`} qrKey={qrKey} where={where} fromApp={fromApp} />;
}

function VisitCouponContent({ qrKey, where, fromApp }: { qrKey: string; where: string; fromApp: boolean }) {
  const [at, setAt] = useState<Date | null | undefined>(undefined); // undefined = 아직 읽기 전
  useEffect(() => {
    setAt(fromApp ? lastScan(qrKey) : scanTime(qrKey)); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage는 브라우저에서만 읽힌다
  }, [fromApp, qrKey]);
  if (at === undefined) return null;
  if (!at) return <p className={s.caption}>골목 바닥의 작품 QR을 찍으면 가게에서 쓰는 방문 확인 쿠폰이 나옵니다.</p>;
  return fromApp ? <CouponTicket where={where} scanAt={at} /> : <CouponPop where={where} scanAt={at} />;
}

/** 브라우저에서 시각을 읽은 뒤에만 마운트한다. 재방문도 연출은 새로 시작한다. */
function CouponPop({ where, scanAt }: { where: string; scanAt: Date }) {
  const [phase, setPhase] = useState<"showing" | "leaving" | "done">("showing");
  const [revealed, setRevealed] = useState(false);
  const ticketRef = useRef<HTMLDivElement>(null);

  // 위치 승인 창이 떠 있는 동안 연출이 그 뒤에서 끝나 버리지 않게, 창에 답한 뒤(허용·거절)에 시작한다.
  // 권한 상태를 알 수 있으면 답하는 즉시, 모르면 위치 결과(useMyPosition: undefined = 묻는 중)가 나온 뒤
  const me = useMyPosition();
  const [asking, setAsking] = useState(true);
  useEffect(() => {
    let status: PermissionStatus | undefined;
    const settle = () => {
      if (status && status.state !== "prompt") setAsking(false);
    };
    navigator.permissions?.query({ name: "geolocation" }).then((st) => {
      status = st;
      settle();
      st.onchange = settle;
    }, () => {});
    return () => {
      if (status) status.onchange = null;
    };
  }, []);
  const ready = !asking || me !== undefined;

  useEffect(() => {
    if (!ready || phase === "done") return;
    // tokens.css의 ms 값을 CSS와 타이머가 함께 사용한다. animationend에는 의존하지 않는다.
    const tokens = getComputedStyle(document.documentElement);
    // CSS 압축이 400ms를 .4s로 바꿔 놓으므로 단위를 보고 ms로 맞춘다
    const duration = (name: string) => {
      const v = tokens.getPropertyValue(name).trim();
      return Number.parseFloat(v) * (v.endsWith("ms") ? 1 : 1000);
    };
    const delay = phase === "showing"
      ? duration("--coupon-pop-enter") + duration("--coupon-pop-hold")
      : duration("--coupon-pop-exit");
    const timer = window.setTimeout(() => setPhase(phase === "showing" ? "leaving" : "done"), delay);
    if (phase === "leaving") return () => window.clearTimeout(timer);

    const dismiss = () => setPhase("leaving");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    document.addEventListener("pointerdown", dismiss, { passive: true });
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [phase, ready]);

  useEffect(() => {
    // 가운데 연출에 가려진 노출은 세지 않는다. 이미 보이는 쿠폰도 종료 직후 한 번 나타난다.
    if (phase !== "done" || revealed || !ticketRef.current) return;
    if (!("IntersectionObserver" in window)) return; // 미지원 환경에서도 쿠폰 자체는 그대로 보인다.
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setRevealed(true);
        observer.disconnect();
      }
    });
    observer.observe(ticketRef.current);
    return () => observer.disconnect();
  }, [phase, revealed]);

  return (
    <>
      <div ref={ticketRef} className={revealed ? s.couponPopInline : undefined}>
        <CouponTicket where={where} scanAt={scanAt} />
      </div>
      {ready && phase !== "done" && createPortal(
        <div className={s.couponPopOverlay} data-leaving={phase === "leaving"}>
          <div className={s.couponPopContent}>
            <p className={s.couponPopMessage} role="status" aria-live="polite">방문 확인 쿠폰이 나왔습니다</p>
            <div aria-hidden="true">
              <CouponTicket where={where} scanAt={scanAt} />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

function ScanNote({ workId, surfaceId }: { workId: string; surfaceId: number | null }) {
  const fromApp = useSearchParams().get("from") === "app";
  const sent = useRef(false); // 개발 모드(StrictMode)는 effect를 두 번 돌린다. 방문이 두 줄 쌓이지 않게 막는다
  useEffect(() => {
    if (fromApp || sent.current) return;
    sent.current = true;
    // 방문 기록은 DB visits(관리자 동선 alley_flows가 읽음). 시연 데이터로 열린 작품은 DB 장비 번호가 없어 기록하지 않는다.
    if (surfaceId) recordVisit(surfaceId, getDeviceId()).catch((err) => console.warn("방문 기록 실패", err));
    // 작가 QR 순위·운영사 집계 시연 화면은 아직 공유 상태(/api/live)를 읽어서 그쪽에도 센다.
    sendLive({ type: "scan", workId, deviceKey: deviceKey() }).catch(() => {});
  }, [fromApp, workId, surfaceId]);
  return null; // 스캔 수는 관리자·작가 화면에서만 본다(12-19 방문객 화면에서 뺌)
}

