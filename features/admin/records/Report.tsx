"use client";

import { useState } from "react";
import {
  alleys, artistById, catalogItem, devices, devicesOf, quarter, scanHours, shareIndex, shopById, shops, split, trackLabel,
  won, workById, works,
} from "@/entities/bonseon/data";
import { useLive } from "@/shared/demo/live";
import { Chip, Tag } from "@/shared/ui";
import { BarChart } from "@/features/admin/common/BarChart";
import s from "@/features/admin/common/admin.module.css";

const QR_SOURCE = "Light On Seoul QR 집계(같은 폰은 작품당 하루 1회), 시연 데이터";
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const alleyName = (id: string) => alleys.find((a) => a.id === id)!.name;

/** 1-4 리포트: 골목을 고르면 그 골목만, 전체면 5곳을 나란히 */
export function Report() {
  const live = useLive();
  const [pick, setPick] = useState("all");
  const inPick = (alleyId: string) => pick === "all" || alleyId === pick;

  if (!live) return <p className={s.note}>집계를 불러오고 있습니다.</p>;

  const scans = live.scans;
  const scanOf = (ids: string[]) => sum(ids.map((id) => scans[id] ?? 0));
  const pickedWorks = works.filter((w) => inPick(w.alleyId));
  const index = shareIndex(scans);
  const ranking = [...pickedWorks].sort((a, b) => index[b.id] - index[a.id]).slice(0, 10);

  const lines = live.orders.flatMap((o) => o.items.map((i) => ({ ...i, item: catalogItem(i.id) })));
  const lineTotal = (l: (typeof lines)[number]) => l.price * l.qty;
  const workSales = sum(lines.filter((l) => l.item?.kind === "work" && inPick(workById(l.id)!.alleyId)).map(lineTotal));
  const goodsSales = sum(lines.filter((l) => l.item?.kind === "goods").map(lineTotal));
  const allSales = sum(live.orders.map((o) => o.total));
  const cut = split(allSales);

  const pickedShops = shops.filter((sh) => inPick(sh.alleyId));
  const gacha = sum(pickedShops.map((sh) => live.gachaGiven[sh.id] ?? 0));
  // 상인 화면 지급 기록(가게·결제 금액·시각), 시연 중 들어온 것만
  const draws = live.gachaLog.filter((l) => inPick(shopById(l.shopId)?.alleyId ?? ""));
  const lastDraw = draws.at(-1);
  const solo = live.soloPicks.filter((id) => pickedWorks.some((w) => w.id === id));
  const where = pick === "all" ? "골목 5곳" : alleyName(pick);

  return (
    <div className={s.screen}>
      <div className={s.chips} role="group" aria-label="골목 고르기">
        <Chip selected={pick === "all"} onClick={() => setPick("all")}>
          전체
        </Chip>
        {alleys.map((a) => (
          <Chip key={a.id} selected={pick === a.id} onClick={() => setPick(a.id)}>
            {a.name}
          </Chip>
        ))}
      </div>

      <dl className={s.stats}>
        <div className={s.stat}>
          <dt>QR 스캔</dt>
          <dd>{scanOf(pickedWorks.map((w) => w.id)).toLocaleString("ko-KR")}회</dd>
          <small>{where} · 작품 {pickedWorks.length}점</small>
        </div>
        <div className={s.stat}>
          <dt>작품당 평균 스캔</dt>
          <dd>{Math.round(scanOf(pickedWorks.map((w) => w.id)) / pickedWorks.length).toLocaleString("ko-KR")}회</dd>
          <small>{quarter.label}</small>
        </div>
        <div className={s.stat}>
          <dt>작품 판매</dt>
          <dd>{won(workSales)}</dd>
          <small>{where} 작품 온라인 판매</small>
        </div>
        <div className={s.stat}>
          <dt>뽑기 지급</dt>
          <dd>{gacha.toLocaleString("ko-KR")}회</dd>
          <small>가게 {pickedShops.length}곳</small>
        </div>
        <div className={`${s.stat} ${s.statWide}`}>
          <dt>골목 개인전</dt>
          <dd>{solo.length}명</dd>
          <small>{solo.length ? `${quarter.soloWeeks} · QR 상위 작가` : "운영사가 우수작가를 확정하면 표시합니다"}</small>
        </div>
      </dl>

      <div className={s.splitEven}>
        <section className={s.card} aria-label="시간대별 스캔 비중">
          <BarChart
            title="시간대별 스캔 비중"
            vertical
            unit="%"
            axis="시각(18시~24시)"
            bars={scanHours.map((h) => ({ key: h.hour, label: h.hour, value: h.pct }))}
            source={`${QR_SOURCE}. 골목 5곳 합계, ${quarter.label}`}
          />
        </section>
        <section className={s.card} aria-label="골목별 스캔 합">
          <BarChart
            title="골목별 스캔 합"
            unit="회"
            axis="골목"
            highlight={pick === "all" ? undefined : pick}
            bars={alleys.map((a) => ({
              key: a.id,
              label: a.name,
              sub: `작품 ${works.filter((w) => w.alleyId === a.id).length}점`,
              value: scanOf(works.filter((w) => w.alleyId === a.id).map((w) => w.id)),
            }))}
            source={QR_SOURCE}
          />
        </section>
      </div>

      {pick !== "all" && (
        <section className={s.card} aria-label="장비별 스캔 합">
          <BarChart
            title={`${alleyName(pick)} 장비별 스캔 합`}
            vertical
            dense
            unit="회"
            axis="장비 번호(골목 시작점부터)"
            bars={devicesOf(pick).map((d) => ({
              key: d.id,
              label: String(d.no),
              value: scanOf(works.filter((w) => w.deviceId === d.id).map((w) => w.id)),
            }))}
            source={`${QR_SOURCE}. 마지막 장비는 작품 2점(나머지 2칸은 테마·QR 안내)`}
          />
        </section>
      )}

      <section className={s.section} aria-labelledby="rank-head">
        <div className={s.sectionHead}>
          <h2 id="rank-head">작품 순위 상위 10</h2>
          <p>장비마다 지나는 사람이 달라 장비 안 비율로 비교합니다. 1.00 = 그 장비 평균</p>
        </div>
        <div className={`${s.card} ${s.tableWrap}`}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col" className={s.right}>순위</th>
                <th scope="col">작품</th>
                <th scope="col">작가</th>
                <th scope="col">골목·장비</th>
                <th scope="col" className={s.right}>스캔</th>
                <th scope="col" className={s.right}>장비 안 비율</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((w, i) => {
                const artist = artistById(w.artistId)!;
                const device = devices.find((d) => d.id === w.deviceId)!;
                return (
                  <tr key={w.id}>
                    <td className={s.right}>{i + 1}</td>
                    <th scope="row">
                      {w.title} {live.soloPicks.includes(w.id) && <Tag tone="inverse">골목 개인전</Tag>}
                    </th>
                    <td>
                      {artist.name}
                      <small>{trackLabel[artist.track!]}</small>
                    </td>
                    <td>
                      {alleyName(w.alleyId)}
                      <small>장비 {device.no}번</small>
                    </td>
                    <td className={s.right}>{(scans[w.id] ?? 0).toLocaleString("ko-KR")}회</td>
                    <td className={s.right}>
                      <b>{index[w.id].toFixed(2)}</b>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className={s.source}>출처: {QR_SOURCE}</p>
        </div>
      </section>

      <div className={s.splitEven}>
        <section className={s.card} aria-labelledby="sale-head">
          <div className={s.cardHead}>
            <h3 id="sale-head">온라인 판매</h3>
            <p>작품과 굿즈, 주문 {live.orders.length}건</p>
          </div>
          <dl className={s.money}>
            <div>
              <dt>판매 합계</dt>
              <dd>{won(allSales)}</dd>
            </div>
            <div>
              <dt>작품{pick === "all" ? "" : `(${alleyName(pick)})`}</dt>
              <dd>{won(workSales)}</dd>
            </div>
            <div>
              <dt>굿즈(골목 구분 없음)</dt>
              <dd>{won(goodsSales)}</dd>
            </div>
            <div>
              <dt>작가 몫 90%</dt>
              <dd>{won(cut.artist)}</dd>
            </div>
            <div>
              <dt>운영사 수수료 10%</dt>
              <dd>{won(cut.ops)}</dd>
            </div>
          </dl>
          <p className={s.source}>출처: Light On Seoul 주문 기록(판매 합계는 골목 5곳 전체), 시연 데이터</p>
        </section>
        <section className={s.card} aria-label="가게별 뽑기 지급">
          <BarChart
            title="가게별 뽑기 지급"
            unit="회"
            axis="가게"
            bars={pickedShops.map((sh) => ({ key: sh.id, label: sh.name, sub: alleyName(sh.alleyId), value: live.gachaGiven[sh.id] ?? 0 }))}
            source={`상인 화면 뽑기 지급 기록, ${quarter.label}, 시연 데이터`}
          />
          <p className={s.note}>
            {lastDraw
              ? `시연 중 지급 ${draws.length}건, 뽑기 손님 결제 합계 ${won(sum(draws.map((l) => l.amount)))}입니다. 마지막 지급은 ${lastDraw.at.slice(11)} ${shopById(lastDraw.shopId)?.name}, 결제 ${won(lastDraw.amount)}입니다.`
              : "시연 중 지급한 뽑기가 아직 없습니다."}
          </p>
        </section>
      </div>
    </div>
  );
}
