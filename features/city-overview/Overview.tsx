"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { alleys, artists, devices, goods, openData, quarter, shops, won, worksPerAlley } from "@/entities/bonseon/data";
import { useLive } from "@/shared/demo/live";
import { AlleyMap, type MapLine } from "@/features/city-common/AlleyMap";
import s from "@/features/city-common/city.module.css";

const lines: MapLine[] = alleys.map((a, i) => ({ id: a.id, no: i + 1, name: a.name, path: a.path }));
const exhibit = artists.filter((a) => a.kind === "exhibit");
const prep = exhibit.filter((a) => a.track === "prep").length;

/** "57만 명", "1,242만 원", "13.0%"에서 숫자만 */
const toNum = (text: string) => Number(text.replace(/[^0-9.]/g, ""));
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const count = (n: number | undefined, unit: string) => (n === undefined ? "-" : `${n.toLocaleString("ko-KR")}${unit}`);

export function Overview() {
  const live = useLive();
  const router = useRouter();
  const [hover, setHover] = useState<string>();

  const scans = live && sum(Object.values(live.scans));
  const sales = live && sum(live.orders.map((o) => o.total));
  const gacha = live && sum(Object.values(live.gachaGiven));

  return (
    <div className={s.screen}>
      <section className={s.section} aria-labelledby="q-head">
        <div className={s.sectionHead}>
          <h2 id="q-head">이번 분기 숫자</h2>
          <p>
            {quarter.label} {quarter.period} · 스캔·판매·뽑기는 2초마다 새로 읽습니다
          </p>
        </div>
        <dl className={s.stats}>
          <div className={s.stat}>
            <dt>전시 작품</dt>
            <dd>{count(sum(alleys.map((a) => worksPerAlley(a.id))), "점")}</dd>
            <small>골목 {alleys.length}곳 · 장비 {devices.length}대</small>
          </div>
          <div className={s.stat}>
            <dt>전시 작가</dt>
            <dd>{count(exhibit.length, "명")}</dd>
            <small>
              예비 {prep} · 청년 {exhibit.length - prep}
            </small>
          </div>
          <div className={s.stat}>
            <dt>굿즈</dt>
            <dd>{count(goods.length, "종")}</dd>
            <small>굿즈 작가 {artists.filter((a) => a.kind === "goods").length}명</small>
          </div>
          <div className={s.stat}>
            <dt>
              <span className={s.liveDot} aria-hidden="true" />
              QR 스캔 누적
            </dt>
            <dd>{count(scans ?? undefined, "회")}</dd>
            <small>같은 폰은 작품당 하루 1회</small>
          </div>
          <div className={s.stat}>
            <dt>
              <span className={s.liveDot} aria-hidden="true" />
              온라인 판매액
            </dt>
            <dd>{sales === null || sales === undefined ? "-" : won(sales)}</dd>
            <small>주문 {live ? live.orders.length : "-"}건 · 작품과 굿즈</small>
          </div>
          <div className={s.stat}>
            <dt>
              <span className={s.liveDot} aria-hidden="true" />
              뽑기 지급
            </dt>
            <dd>{count(gacha ?? undefined, "회")}</dd>
            <small>참여 가게 {shops.length}곳</small>
          </div>
        </dl>
      </section>

      <section className={s.section} aria-labelledby="map-head">
        <div className={s.sectionHead}>
          <h2 id="map-head">테마길 5곳</h2>
          <p>도봉구 방학동·쌍문동, 골목상권 안 여성안심귀갓길 구간</p>
        </div>
        <div className={s.split}>
          <div className={s.mapCard}>
            <AlleyMap
              lines={lines}
              active={hover}
              onPick={(id) => router.push(`/city/alleys/${id}`)}
              label="테마길 5곳 지도. 번호를 누르면 골목 상세로 갑니다"
            />
          </div>
          <ol className={s.alleyList}>
            {alleys.map((a, i) => (
              <li key={a.id}>
                <Link
                  href={`/city/alleys/${a.id}`}
                  className={s.alleyItem}
                  data-on={hover === a.id || undefined}
                  onMouseEnter={() => setHover(a.id)}
                  onMouseLeave={() => setHover(undefined)}
                  onFocus={() => setHover(a.id)}
                  onBlur={() => setHover(undefined)}
                >
                  <span className={s.alleyNo}>{i + 1}</span>
                  <span className={s.alleyName}>
                    <b>{a.name}</b>
                    <span>
                      {a.zones.map((z) => z.name).join(" · ")} · {a.route}
                    </span>
                  </span>
                  <span className={`${s.alleyMeta} ${s.num}`}>
                    {a.lengthM}m · 장비 {devices.filter((d) => d.alleyId === a.id).length}대 · 작품 {worksPerAlley(a.id)}점
                  </span>
                  <span className={s.alleyTheme}>테마 「{a.theme}」</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={s.section} aria-labelledby="why-head">
        <div className={s.sectionHead}>
          <h2 id="why-head">근거</h2>
          <p>골목상권과 발달상권 중앙값 비교</p>
        </div>
        <div className={s.card}>
          <p className={s.takeaway}>{openData.takeaway}</p>
          <ul className={s.evidence}>
            {openData.rows.map((r) => {
              const [mine, base] = [toNum(r.alley), toNum(r.developed)];
              const top = Math.max(mine, base);
              return (
                <li key={r.label}>
                  <b>{r.label}</b>
                  <span className={s.pair}>
                    <span>골목상권</span>
                    <span className={s.pairTrack}>
                      <span style={{ width: `${(mine / top) * 100}%` }} />
                    </span>
                    <span>{r.alley}</span>
                  </span>
                  <span className={s.pair}>
                    <span>발달상권</span>
                    <span className={s.pairTrack} data-base="">
                      <span style={{ width: `${(base / top) * 100}%` }} />
                    </span>
                    <span>{r.developed}</span>
                  </span>
                  <span className={s.ratio}>{r.ratio}</span>
                </li>
              );
            })}
          </ul>
          <p className={s.source}>출처: {openData.source}</p>
        </div>
      </section>
    </div>
  );
}
