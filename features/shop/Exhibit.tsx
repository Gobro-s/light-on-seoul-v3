"use client";

import { useState, type CSSProperties } from "react";
import { artistById, devicesOf, ROTATE_MIN, themeSlides, trackLabel, works, worksOf } from "@/entities/bonseon/data";
import { slideText } from "@/shared/demo/live";
import { Dropdown, ListRow, Person, Tag, look } from "@/shared/ui";
import { ShopPage, type ShopCtx } from "./ShopPage";
import s from "./shop.module.css";

export function Exhibit() {
  return (
    <ShopPage title="우리 골목 전시" tab="전시">
      {(ctx) => <ExhibitBody {...ctx} />}
    </ShopPage>
  );
}

function ExhibitBody({ shop, alley, live }: ShopCtx) {
  const [picked, setPicked] = useState(shop.nearDeviceId);
  const list = devicesOf(alley.id);
  const scanOf = (id: string) => live?.scans[id] ?? 0;
  const perDevice = list.map((d) => ({ d, n: works.filter((w) => w.deviceId === d.id).reduce((sum, w) => sum + scanOf(w.id), 0) }));
  const max = Math.max(1, ...perDevice.map((x) => x.n));
  const total = worksOf(alley.id).reduce((sum, w) => sum + scanOf(w.id), 0);
  const ours = list.find((d) => d.id === shop.nearDeviceId)!;
  const device = list.find((d) => d.id === picked)!;
  const onDevice = works.filter((w) => w.deviceId === picked).sort((a, b) => a.slot - b.slot);
  const guides = themeSlides.filter((t) => t.deviceId === picked);
  const crew = artistById(onDevice[0].artistId)!;

  return (
    <div className={look.stack}>
      <div className={`${look.stack} ${s.cols}`}>
        <section className={look.card}>
          <div className={look.titleBlock}>
            <h2 className={look.h2}>{alley.name}</h2>
            <p className={look.sub}>골목 테마 &quot;{alley.theme}&quot;</p>
          </div>
          <dl className={look.facts}>
            <div>
              <dt>장비</dt>
              <dd>{list.length}대</dd>
            </div>
            <div>
              <dt>전시 작품</dt>
              <dd>{worksOf(alley.id).length}점</dd>
            </div>
            <div>
              <dt>이번 분기 스캔</dt>
              <dd>{live ? `${total.toLocaleString("ko-KR")}회` : "…"}</dd>
            </div>
          </dl>
          <p className={look.caption}>
            {alley.route} 귀갓길 {alley.lengthM}m, 장비마다 작가 1명의 작품을 {ROTATE_MIN}분씩 바꿔 비춥니다.
          </p>
        </section>

        <figure className={`${look.card} ${s.chart}`}>
          <figcaption className={look.cardHead}>
            <h3 className={look.h3}>장비별 QR 스캔</h3>
            <span className={look.caption}>이번 분기 · 단위 회</span>
          </figcaption>
          <div className={s.plot}>
            <span className={s.yTop}>{max.toLocaleString("ko-KR")}</span>
            <div className={s.columns} aria-hidden="true">
              {perDevice.map(({ d, n }) => (
                <span key={d.id} className={s.column}>
                  <span className={d.id === ours.id ? s.fillOn : s.fill} style={{ "--h": `${(n / max) * 100}%` } as CSSProperties} />
                </span>
              ))}
            </div>
            <span className={s.yZero}>0</span>
          </div>
          <div className={s.axis}>
            <span>1번</span>
            <span>장비 번호(골목 시작부터)</span>
            <span>{list.length}번</span>
          </div>
          <p className={look.small}>
            보라 막대가 우리 가게 앞 {ours.no}번 장비({perDevice.find((x) => x.d.id === ours.id)!.n.toLocaleString("ko-KR")}회)입니다. 출처: Light On Seoul QR
            스캔 집계⁠(같은 폰은 작품당 하루 1회, 시연용)
          </p>
        </figure>
      </div>

      <section className={look.card}>
        <Dropdown
          label="장비 고르기"
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
          options={list.map((d) => ({ value: d.id, label: `${d.no}번 장비 · ${d.positionM}m${d.id === ours.id ? " · 우리 가게 앞" : ""}` }))}
        />
        <div className={look.cardHead}>
          <h3 className={look.h3}>{device.no}번 장비</h3>
          <div className={look.cardHead}>
            {device.id === ours.id && <Tag tone="accent">우리 가게 앞</Tag>}
            <Tag tone="inverse">{crew.track ? trackLabel[crew.track] : "작가"}</Tag>
          </div>
        </div>
        <Person name={crew.name} />
        <ul className={`${look.rows} ${s.catalog}`}>
          {onDevice.map((w) => {
            return (
              <ListRow
                key={w.id}
                href={`/s/${w.id}`}
                image={w.image}
                round
                title={w.title}
                sub={<>{w.slot}번 칸 · QR 스캔 {live ? `${scanOf(w.id).toLocaleString("ko-KR")}회` : "…"}</>}
              />
            );
          })}
          {guides.map((t) => (
            <ListRow key={t.slot} title={t.title} sub={<>{t.slot}번 칸 · {slideText(t, live)}</>} />
          ))}
        </ul>
        <p className={look.caption}>작품을 누르면 시민이 QR로 여는 작품 페이지가 열립니다.</p>
      </section>
    </div>
  );
}
