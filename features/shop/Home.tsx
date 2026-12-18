"use client";

import Image from "next/image";
import Link from "next/link";
import { artistById, devices, leftLabel, ROTATE_MIN, ROTATE_SEC, trackLabel, won, works } from "@/entities/bonseon/data";
import { Button, GoboStage, Person, Tag, Thumb, look } from "@/shared/ui";
import { ShopPage, type ShopCtx } from "./ShopPage";
import { useNowSec } from "./store";
import s from "./shop.module.css";

export function Home() {
  return (
    <ShopPage title="우리 가게" tab="홈">
      {(ctx) => <HomeBody {...ctx} />}
    </ShopPage>
  );
}

function HomeBody({ shop, alley, threshold, given, stock }: ShopCtx) {
  const now = useNowSec();
  const device = devices.find((d) => d.id === shop.nearDeviceId)!;
  const slides = works.filter((w) => w.deviceId === device.id).sort((a, b) => a.slot - b.slot);
  // 장비는 ROTATE_SEC(5분)마다 다음 칸으로 넘어간다. 벽시계로 계산해 어느 기기에서 봐도 같은 작품
  const work = slides[Math.floor(now / ROTATE_SEC) % slides.length];
  const artist = artistById(work.artistId)!;

  return (
    <div className={`${look.stack} ${s.cols}`}>
      <section className={`${look.card} ${s.areaShop}`}>
        <div className={s.shopHead}>
          <Thumb src={shop.image} size="list" />
          <div className={look.titleBlock}>
            <h2 className={look.h2}>{shop.name}</h2>
            <p className={look.caption}>
              {shop.category} · {alley.name} · {alley.dong}
            </p>
          </div>
        </div>
      </section>

      <section className={`${look.stack} ${s.areaFloor}`}>
        <h2 className={look.h2}>지금 가게 앞 바닥</h2>
        <GoboStage caption={<>다음 작품까지 {leftLabel(ROTATE_SEC - (now % ROTATE_SEC))}</>}>
          <span className={`${look.thumb} ${look.thumbRound} ${s.goboSlides}`}>
            {slides.map((w) => (
              <Image key={w.id} src={w.image} alt={w.id === work.id ? w.title : ""} fill sizes="240px" data-on={w.id === work.id || undefined} />
            ))}
          </span>
        </GoboStage>
        <ol className={s.dots} aria-label={`${device.no}번 장비 ${slides.length}칸 중 ${work.slot}번째`}>
          {slides.map((w) => (
            <li key={w.id} aria-current={w.id === work.id || undefined} />
          ))}
        </ol>
        <div className={look.card}>
          <div className={look.cardHead}>
            <h3 className={look.h3}>작가</h3>
            <Tag tone="inverse">{artist.track ? trackLabel[artist.track] : "작가"}</Tag>
          </div>
          <Person name={artist.name}>
            <p className={look.caption}>&quot;{work.title}&quot;</p>
          </Person>
          <p className={look.caption}>
            가게 앞 {device.no}번 장비가 {artist.name} 작가의 작품 {slides.length}점을 {ROTATE_MIN}분마다 바꿔 비춥니다. 골목 테마는 &quot;{alley.theme}&quot;입니다.
          </p>
          <Link href="/shop/exhibit" className={look.more}>
            우리 골목 전시 보기
          </Link>
        </div>
      </section>

      <section className={`${look.card} ${s.areaGacha}`}>
        <div className={look.cardHead}>
          <h3 className={look.h3}>뽑기</h3>
          <Link href="/shop/stock" className={look.more}>재고 보기</Link>
        </div>
        <dl className={look.facts}>
          <div>
            <dt>남은 재고</dt>
            <dd>{stock === null ? "…" : `${stock}개`}</dd>
          </div>
          <div>
            <dt>이번 분기 지급</dt>
            <dd>{given === null ? "…" : `${given}회`}</dd>
          </div>
          <div>
            <dt>기준 금액</dt>
            <dd>{won(threshold)}</dd>
          </div>
        </dl>
        <p className={look.notice}>손님이 기준 금액 이상 사면 뽑기 1회를 드립니다. 굿즈는 서울시가 사서 넣어 줍니다.</p>
        <Button href="/shop/gacha" size="large" full>
          뽑기 지급하기
        </Button>
      </section>
    </div>
  );
}
