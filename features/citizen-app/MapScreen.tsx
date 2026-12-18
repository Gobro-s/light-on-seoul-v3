"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ROTATE_SEC,
  SLOTS_PER_DEVICE,
  alleyById,
  alleySource,
  artistById,
  devicesOf,
  shopsOf,
  themeSlides,
  won,
  worksOf,
} from "@/entities/bonseon/data";
import { slideText, themeOf, thresholdOf, useLive } from "@/shared/demo/live";
import { AlleyMap } from "./AlleyMap";
import { AlleyChips, CitizenPage, Thumb } from "./parts";
import { useHash, useSeconds, useSession } from "./store";
import s from "./citizen.module.css";

/** 테마길 5곳 지도와 고른 골목의 테마·지금 비추는 작품·참여 가게 */
export function MapScreen() {
  const router = useRouter();
  const session = useSession();
  const live = useLive();
  useEffect(() => {
    if (session === null) router.replace("/citizen/login");
  }, [session, router]);

  const hash = useHash();
  const [picked, setPicked] = useState<string | null>(null);
  const id = picked ?? (alleyById(hash) ? hash : "r1");
  const alley = alleyById(id)!;
  const list = devicesOf(id);
  const works = worksOf(id);
  const shops = shopsOf(id);

  const sec = useSeconds();
  const slot = (Math.floor(sec / ROTATE_SEC) % SLOTS_PER_DEVICE) + 1;
  const wait = ROTATE_SEC - (sec % ROTATE_SEC);

  return (
    <CitizenPage title="테마길 지도" tab="지도">
      <div className={s.mapLayout}>
        <div className={s.mapCol}>
          <AlleyMap selected={id} onSelect={setPicked} />
          <ul className={s.legend} aria-label="지도 표시">
            <li><i className={s.keyLine} />테마길</li>
            <li><i className={s.keyDevice} />조명 장비</li>
            <li><i className={s.keyShop} />참여 가게</li>
          </ul>
          <p className={s.small}>골목 자료: {alleySource}</p>
        </div>

        <div className={s.panel}>
          <AlleyChips value={id} onChange={setPicked} all={false} />

          <section className={s.card} aria-labelledby="alley">
            <div className={s.titleBlock}>
              <h2 id="alley" className={s.h2}>
                {alley.name}
              </h2>
              <p className={s.sub}>테마 「{themeOf(alley, live)}」</p>
            </div>
            <dl className={s.stats}>
              <div>
                <dt>길이</dt>
                <dd>{alley.lengthM}m</dd>
              </div>
              <div>
                <dt>장비</dt>
                <dd>{list.length}대</dd>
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
              {alley.dong} · 여성안심귀갓길 {alley.route} · {alley.zones.map((z) => z.name).join(", ")} 상권
            </p>
          </section>

          <section aria-labelledby="now">
            <div className={s.cardHead}>
              <h3 id="now" className={s.h3}>
                지금 비추는 작품
              </h3>
              <span className={s.caption} aria-live="off">
                {sec ? `${wait}초 뒤 바뀝니다` : `${ROTATE_SEC}초마다 바뀝니다`}
              </span>
            </div>
            <div className={s.strip}>
              {list.map((d) => {
                const work = works.find((w) => w.deviceId === d.id && w.slot === slot);
                if (!work) {
                  const slide = themeSlides.find((t) => t.deviceId === d.id && t.slot === slot);
                  return (
                    <div key={d.id} className={s.tile}>
                      <span className={s.slide}>{slide && slideText(slide, live)}</span>
                      <b>{slide?.title}</b>
                      <span>{d.no}번 장비</span>
                    </div>
                  );
                }
                return (
                  <Link key={d.id} href={`/citizen/q/${work.id}?from=app`} className={s.tile}>
                    <Thumb src={work.image} round />
                    <b>{work.title}</b>
                    <span>
                      {d.no}번 장비 · {artistById(work.artistId)?.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className={s.card} aria-labelledby="shops">
            <div className={s.cardHead}>
              <h3 id="shops" className={s.h3}>
                참여 가게
              </h3>
              <Link className={s.more} href="/citizen/shops">
                가게 모두 보기
              </Link>
            </div>
            <ul className={s.rows}>
              {shops.map((sh) => (
                <li key={sh.id}>
                  <Link href={`/citizen/shops#${sh.id}`} className={s.row}>
                    <Thumb src={sh.image} size={56} />
                    <span className={s.rowText}>
                      <b>{sh.name}</b>
                      <span>
                        {sh.category} · {won(thresholdOf(sh, live))} 이상 사면 뽑기 1회
                      </span>
                    </span>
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
