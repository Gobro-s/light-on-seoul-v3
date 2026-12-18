"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  alleyById,
  goods,
  leftLabel,
  ROTATE_SEC,
  SLOTS_PER_DEVICE,
  trackLabel,
  won,
} from "@/entities/bonseon/data";
import { getDeviceId, recordVisit } from "@/entities/visit";
import { deviceKey, sendLive, themeOf, useLive } from "@/shared/demo/live";
import { lastScan, scanTime } from "@/shared/demo/scan";
import { Button, CouponTicket, Icon, Tag } from "@/shared/ui";
import type { QrView } from "./api/qr";
import { ArtistProfile, CitizenPage, Thumb } from "./parts";
import { addToCart, distanceText, editionSize, maxQty, orderNote, useSeconds, useShopOrder } from "./store";
import s from "./s.module.css";

/** 바닥 작품 QR이 여는 페이지: 작품·작가(포트폴리오) → 작품 설명 → 방문 확인 쿠폰 → 쿠폰 쓰는 가게 → 구매 */
// 데이터는 서버(api/qr.ts)가 팀 DB에서, 없으면 시연 데이터에서 만들어 넘긴다.
export function WorkScreen({ view }: { view: QrView }) {
  const router = useRouter();
  const live = useLive();
  const { rows: nearShops, located } = useShopOrder(view.shops);
  const { work, artist, alley, device } = view;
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
                <Thumb src={work.image} alt={`${work.title}, ${artist.name}`} round priority />
              </span>
            </span>
            <figcaption>
              {place.name}
              <ShowTime slot={work.slot} />
            </figcaption>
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
            <Link className={s.more} href={`/s/artists/${artist.id}`}>
              포트폴리오 보기 <Icon name="다음" size={18} />
            </Link>
          </section>

          <section className={s.card} aria-labelledby="about">
            <h3 id="about" className={s.h3}>
              작품 설명
            </h3>
            <p className={`${s.body} ${s.lines}`}>{(live?.workEdits[work.id] ?? work.description).replaceAll(". ", ".\n")}</p>
            <p className={s.caption}>
              {work.medium} · {work.edition}
            </p>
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
              <Link className={s.more} href="/s/market">
                굿즈 {goods.length}종 보기
              </Link>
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
          <Link className={s.more} href={`/s/works#${alley.id}`}>
            {view.sameAlley.length}점 모두 보기
          </Link>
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
  const [at, setAt] = useState<Date | null | undefined>(undefined); // undefined = 아직 읽기 전
  useEffect(() => {
    setAt(fromApp ? lastScan(qrKey) : scanTime(qrKey)); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage는 브라우저에서만 읽힌다
  }, [fromApp, qrKey]);
  if (at === undefined) return null;
  if (!at) return <p className={s.caption}>골목 바닥의 작품 QR을 찍으면 가게에서 쓰는 방문 확인 쿠폰이 나옵니다.</p>;
  return <CouponTicket where={where} scanAt={at} />;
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

/** 이 그림이 장비에 언제 뜨는지. 장비는 벽시계로 ROTATE_SEC마다 다음 칸으로 넘어간다(지도 화면과 같은 계산) */
function ShowTime({ slot }: { slot: number }) {
  const sec = useSeconds();
  if (!sec) return null; // 서버 그림에는 시각이 없다
  const ahead = (slot - 1 - (Math.floor(sec / ROTATE_SEC) % SLOTS_PER_DEVICE) + SLOTS_PER_DEVICE) % SLOTS_PER_DEVICE;
  return <> · {ahead ? `${leftLabel(ahead * ROTATE_SEC - (sec % ROTATE_SEC))} 뒤 상영 예정` : "지금 상영 중"}</>;
}
