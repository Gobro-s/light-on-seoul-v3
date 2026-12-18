"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import {
  ROTATE_MIN,
  ROTATE_SEC,
  SLOTS_PER_DEVICE,
  alleyById,
  alleySource,
  artistById,
  devicesOf,
  shopsOf,
  themeSlides,
  walkMinutes,
  won,
  worksOf,
} from "@/entities/bonseon/data";
import { hungAt, slideText, themeOf, thresholdOf, useLive } from "@/shared/demo/live";
import { Icon } from "@/shared/ui";
import { AlleyMap } from "./AlleyMap";
import { isNatureOriginal, workImage } from "./model/workImage";
import { AlleyChips, CitizenPage, Thumb } from "./parts";
import { useHash, useSeconds, useShopOrder } from "./store";
import s from "./s.module.css";

// 지도에서만 현장 투사 예시를 사용한다. 작품 목록과 구매 화면은 원작을 사용한다.
const projections: Partial<Record<string, string>> = {
  w140: "05-ginkgo",
  w141: "04-cosmos",
  w145: "02-stream",
  w146: "01-fern",
  w147: "06-deer",
  w151: "03-bamboo",
};

/** 테마길 5곳 지도와 고른 골목의 테마·지금 비추는 작품·참여 가게 */
export function MapScreen() {
  const live = useLive();

  const hash = useHash();
  const [picked, setPicked] = useState<string | null>(null);
  const id = picked ?? (alleyById(hash) ? hash : "r1");
  const alley = alleyById(id)!;
  const list = devicesOf(id);
  const works = worksOf(id);
  const shops = shopsOf(id);
  const { rows: nearShops } = useShopOrder(shops);

  const sec = useSeconds();
  const slot = (Math.floor(sec / ROTATE_SEC) % SLOTS_PER_DEVICE) + 1;

  // 자연 원화는 작품 탭 순서로 고정한다. 같은 장비에 새로 송출한 작품은 뒤에 따로 보여 준다.
  const featured = works.filter(isNatureOriginal);
  const rotating = list.map((d) => {
    const work = works.find((w) => w.deviceId === d.id && w.slot === slot);
    return { d, work, fresh: work ? hungAt(d.id, slot, live) : null };
  }).filter(({ work, fresh }) => fresh || !work || !isNatureOriginal(work));
  const tiles = [
    ...featured.map((work) => ({ d: list.find((d) => d.id === work.deviceId)!, work, fresh: null })),
    ...rotating,
  ];

  return (
    <CitizenPage title="테마길 지도" tab="지도" cart={false}>
      <div className={s.mapLayout}>
        <div className={s.mapCol}>
          <div className={s.mapCard}>
            <AlleyMap selected={id} onSelect={setPicked} />
          </div>
          <ul className={s.legend} aria-label="지도 표시">
            <li><i className={s.keyLine} />테마길</li>
            <li><i className={s.keyShop} />참여 가게</li>
          </ul>
          <p className={s.small}>골목 자료: {alleySource}</p>
        </div>

        <div className={s.panel}>
          <AlleyChips value={id} onChange={setPicked} all={false} />

          <section className={s.card} aria-labelledby="alley">
            <div className={s.titleBlock}>
              <h2 id="alley" className={s.h2}>
                {alley.tag} 테마
              </h2>
              <p className={s.sub}>작품명 &quot;{themeOf(alley, live)}&quot;</p>
            </div>
            <dl className={s.stats}>
              <div>
                <dt>길이</dt>
                <dd>{alley.lengthM}m</dd>
              </div>
              <div>
                <dt>소요시간</dt>
                <dd>{walkMinutes(alley.lengthM)}분</dd>
              </div>
              <div>
                <dt>작품</dt>
                <dd>{works.length}점</dd>
              </div>
              <div>
                <dt>가게</dt>
                <dd>{shops.length}곳</dd>
              </div>
            </dl>
            <p className={s.caption}>
              {alley.dong} {alley.name}
            </p>
          </section>

          <section aria-labelledby="now" className={s.nowSection}>
            <div className={s.cardHead}>
              <h3 id="now" className={s.h3}>
                지금 비추는 작품
              </h3>
            </div>
            <p className={s.caption}>
              {featured.length > 0 && `자연 테마 원화 ${featured.length}점을 먼저 보여 드립니다. `}
              작품 하나를 {ROTATE_MIN}분씩 돌아가며 비춥니다.
            </p>
            <ArtworkPager key={id} columns={featured.length ? 3 : 2}>
              {tiles.map(({ d, work, fresh }) => {
                if (!work) {
                  const slide = themeSlides.find((t) => t.deviceId === d.id && t.slot === slot);
                  return (
                    <div key={d.id} className={s.nowTile}>
                      <span className={s.slide}>{slide && slideText(slide, live)}</span>
                      <b>{slide?.title}</b>
                      <span>{alley.name}</span>
                    </div>
                  );
                }
                // 운영사가 이 장비에 새로 건 작품(송출)이 있으면 그것을 비춘다. 아직 작품 상세 화면은 없어 누르지 않는 칸으로 둔다
                if (fresh) {
                  return (
                    <div key={d.id} className={s.nowTile}>
                      <Thumb src={fresh.image} round />
                      <b>{fresh.title}</b>
                      <span>
                        {d.no}번 장비 · {fresh.name}
                      </span>
                    </div>
                  );
                }
                return (
                  <Link key={work.id} href={`/s/${work.id}?from=app`} className={s.nowTile}>
                    <Thumb src={projections[work.id] ? `/s/art/${projections[work.id]}-round.webp` : workImage(work)} round />
                    <b>{work.title}</b>
                    <span>
                      {d.no}번 장비 · {artistById(work.artistId)?.name}
                    </span>
                  </Link>
                );
              })}
            </ArtworkPager>
          </section>

          <section className={s.card} aria-labelledby="shops">
            <div className={s.cardHead}>
              <h3 id="shops" className={s.h3}>
                참여 가게
              </h3>
            </div>
            <ul className={s.rows}>
              {nearShops.slice(0, 4).map(({ shop: sh, open }) => (
                <li key={sh.id}>
                  <Link href={`/s/shops#${sh.id}`} className={s.row}>
                    <Thumb src={sh.image} size={56} />
                    <span className={s.rowText}>
                      <b>{sh.name}</b>
                      <span>
                        {open === null ? sh.category : open ? "영업 중" : "지금 닫음"} · {won(thresholdOf(sh, live))} 이상 사면 뽑기 1회
                      </span>
                    </span>
                    <Icon name="다음" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </CitizenPage>
  );
}

function ArtworkPager({ children, columns }: { children: ReactNode[]; columns: 2 | 3 }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const pageSize = columns * 2;
  const pages = Array.from({ length: Math.ceil(children.length / pageSize) }, (_, i) =>
    children.slice(i * pageSize, (i + 1) * pageSize),
  );

  function followScroll(element: HTMLDivElement) {
    const first = element.children[0] as HTMLElement;
    const second = element.children[1] as HTMLElement | undefined;
    if (!second) return;
    const stride = second.offsetLeft - first.offsetLeft;
    setActive(Math.max(0, Math.min(pages.length - 1, Math.round(element.scrollLeft / stride))));
  }

  function showPage(index: number) {
    const page = track.current?.children[index] as HTMLElement | undefined;
    if (page) track.current?.scrollTo({ left: page.offsetLeft });
  }

  return (
    <>
      <div ref={track} className={s.nowTrack} data-columns={columns} onScroll={(e) => followScroll(e.currentTarget)}>
        {pages.map((tiles, i) => (
          <div key={i} className={s.nowPage} role="group" aria-label={`${i + 1}쪽`}>
            {tiles}
          </div>
        ))}
      </div>
      <div className={s.pageDots} role="group" aria-label="작품 목록 쪽 선택">
        {pages.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i + 1}쪽`}
            aria-current={i === active ? "page" : undefined}
            onClick={() => showPage(i)}
          />
        ))}
      </div>
    </>
  );
}
