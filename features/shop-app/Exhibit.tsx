"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { artistById, devicesOf, ROTATE_SEC, themeSlides, trackLabel, works, worksOf } from "@/entities/bonseon/data";
import { slideText } from "@/shared/demo/live";
import { Dropdown, Tag } from "@/shared/ui";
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

  return (
    <>
      <section className={s.section}>
        <div>
          <h2>{alley.name}</h2>
          <p className={s.muted}>골목 테마 「{alley.theme}」</p>
        </div>
        <dl className={s.stats}>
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
        <p className={s.muted}>
          {alley.route} 귀갓길 {alley.lengthM}m에 장비 {list.length}대가 서 있고, 장비마다 작품을 {ROTATE_SEC}초씩 바꿔 비춥니다.
        </p>
      </section>

      <figure className={s.chart}>
        <figcaption className={s.sectionHead}>
          <h2>장비별 QR 스캔</h2>
          <span className={s.muted}>이번 분기 · 단위 회</span>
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
        <p className={s.source}>
          보라 막대가 우리 가게 앞 {ours.no}번 장비({perDevice.find((x) => x.d.id === ours.id)!.n.toLocaleString("ko-KR")}회)입니다. 출처: Light On Seoul QR
          스캔 집계(같은 폰은 작품당 하루 1회, 시연용)
        </p>
      </figure>

      <section className={s.section}>
        <Dropdown
          label="장비 고르기"
          value={picked}
          onChange={(e) => setPicked(e.target.value)}
          options={list.map((d) => ({ value: d.id, label: `${d.no}번 장비 · ${d.positionM}m${d.id === ours.id ? " · 우리 가게 앞" : ""}` }))}
        />
        <div className={s.sectionHead}>
          <h2>{device.no}번 장비 작품</h2>
          {device.id === ours.id && <Tag tone="accent">우리 가게 앞</Tag>}
        </div>
        <ul className={s.works}>
          {onDevice.map((w) => {
            const artist = artistById(w.artistId)!;
            return (
              <li key={w.id}>
                <Link href={`/citizen/q/${w.id}`} className={s.work}>
                  <span className={s.workImg}>
                    <Image src={w.image} alt={w.title} fill sizes="96px" />
                  </span>
                  <span className={s.pickText}>
                    <span>{w.slot}번 칸</span>
                    <strong>{w.title}</strong>
                    <span>
                      {artist.name} · {artist.track ? trackLabel[artist.track] : "작가"}
                    </span>
                    <span className={s.scan}>QR 스캔 {live ? `${scanOf(w.id).toLocaleString("ko-KR")}회` : "…"}</span>
                  </span>
                </Link>
              </li>
            );
          })}
          {guides.map((t) => (
            <li key={t.slot} className={s.work}>
              <span className={s.workImg} />
              <span className={s.pickText}>
                <span>{t.slot}번 칸</span>
                <strong>{t.title}</strong>
                <span>{slideText(t, live)}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className={s.source}>작품을 누르면 시민이 QR로 여는 작품 페이지가 열립니다.</p>
      </section>
    </>
  );
}
