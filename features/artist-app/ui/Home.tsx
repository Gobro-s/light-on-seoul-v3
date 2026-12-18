"use client";

import Image from "next/image";
import Link from "next/link";
import { Tag } from "@/shared/ui";
import type { LiveState } from "@/shared/demo/live";
import {
  alleyById,
  devicesOf,
  nextQuarter,
  quarter,
  ROTATE_SEC,
  SLOTS_PER_DEVICE,
  trackLabel,
  won,
  devices,
  type Artist,
} from "@/entities/bonseon/data";
import { APPS_KEY, applicationsOf, myGoods, myWorks, rankOf, readJson, salesOf, useStored, type MyApplication } from "../model";
import { ArtistShell } from "./Shell";
import { Row, Stat } from "./parts";
import s from "../artist.module.css";

export function Home() {
  return (
    <ArtistShell title="홈" active="홈">
      {({ artist, live }) => (
        <>
          <div className={s.intro}>
            <h2>{artist.name} 작가</h2>
            <p>{artist.kind === "goods" ? `굿즈 작가 · ${artist.field}` : `${trackLabel[artist.track!]} · ${quarter.label} 전시 중`}</p>
          </div>
          {artist.kind === "goods" ? <GoodsHome artist={artist} live={live} /> : <ExhibitHome artist={artist} live={live} />}
        </>
      )}
    </ArtistShell>
  );
}

function ExhibitHome({ artist, live }: { artist: Artist; live: LiveState | null }) {
  const work = myWorks(artist)[0];
  const alley = alleyById(work.alleyId)!;
  const device = devices.find((d) => d.id === work.deviceId)!;
  const line = devicesOf(alley.id);
  const scans = live?.scans ?? {};
  const rank = live ? rankOf(work, scans) : null;
  const picked = live?.soloPicks.includes(work.id);
  const sales = salesOf(work.id, live);

  return (
    <div className={s.cols}>
      <div className={s.col}>
        <section className={s.card} aria-label="전시 자리">
          <div className={s.cardHead}>
            <h3>{alley.name}</h3>
            <Tag tone="accent">{alley.route}</Tag>
          </div>
          <p className={s.body}>테마 「{alley.theme}」</p>
          <div className={s.alleyLine} role="img" aria-label={`장비 ${line.length}대 중 ${device.no}번`}>
            {line.map((d) => (
              <span key={d.id} className={`${s.dev} ${d.id === device.id ? s.devMine : ""}`} style={{ left: `${(d.positionM / alley.lengthM) * 100}%` }} />
            ))}
          </div>
          <div className={s.lineEnds}><span>0m</span><span>{alley.lengthM}m</span></div>
          <dl className={s.rows}>
            <Row k="내 자리" v={`장비 ${device.no}번 · ${work.slot}번 칸`} />
            <Row k="골목 시작에서" v={`${device.positionM}m`} />
            <Row k="작품" v={`「${work.title}」`} />
          </dl>
          <p className={s.muted}>장비 1대에 고보판 {SLOTS_PER_DEVICE}장이 {ROTATE_SEC}초마다 바뀌며 비춥니다.</p>
        </section>

        <section className={s.card} aria-label="QR 스캔">
          <div className={s.cardHead}>
            <h3>내 작품 QR 스캔</h3>
            <Link className={s.link} href="/artist/works">작품 보기</Link>
          </div>
          <div className={s.stats}>
            <Stat k="이번 분기" v={live ? `${scans[work.id].toLocaleString("ko-KR")}회` : "…"} />
            <Stat k="장비 안 순위" v={rank ? `${rank.deviceRank}위 / ${rank.deviceSize}점` : "…"} />
            <Stat k="골목 안 순위" v={rank ? `${rank.alleyRank}위 / ${rank.alleySize}점` : "…"} />
            <Stat k="장비 평균 대비" v={rank ? `${rank.index.toFixed(2)}배` : "…"} />
          </div>
          <p className={s.muted}>같은 폰은 작품당 하루 1회만 셉니다. 자리마다 지나는 사람이 달라 장비 평균 대비 비율로 순위를 매깁니다.</p>
        </section>
      </div>

      <div className={s.col}>
        <section className={`${s.card} ${picked ? s.accent : ""}`} aria-label="골목 개인전">
          <div className={s.cardHead}>
            <h3>골목 개인전</h3>
            {picked && <Tag tone="inverse">뽑힘</Tag>}
          </div>
          <p className={s.body}>
            {picked ? "우수작가로 뽑혔습니다. " : "QR 스캔 상위 작가는 우수작가로 뽑혀 "}
            <span className={s.nowrap}>{quarter.soloWeeks}</span>
            {picked ? `에 ${alley.name} 골목 전체를 작가님 작품으로 비춥니다.` : "에 골목 하나를 혼자 씁니다."}
          </p>
        </section>

        <section className={s.card} aria-label="판매">
          <div className={s.cardHead}>
            <h3>온라인 판매</h3>
            <Link className={s.link} href="/artist/settle">정산 보기</Link>
          </div>
          <dl className={s.rows}>
            <Row k="판매가" v={work.price ? won(work.price) : "판매하지 않음"} />
            <Row k="팔린 수" v={`${sales.qty}점`} />
            <Row k="판매액" v={won(sales.amount)} />
          </dl>
        </section>

        <Applications artist={artist} live={live} />
      </div>
    </div>
  );
}

function GoodsHome({ artist, live }: { artist: Artist; live: LiveState | null }) {
  const item = myGoods(artist)[0];
  const sales = salesOf(item.id, live);
  const newQty = sales.qty - item.onlineSold;

  return (
    <div className={s.cols}>
      <div className={s.col}>
        <section className={s.card} aria-label="내 상품">
          <div className={s.media}>
            <Image className={s.thumb} src={item.image} alt={item.name} width={400} height={300} unoptimized />
            <div className={s.col}>
              <h3>{item.name}</h3>
              <dl className={s.rows}>
                <Row k="종류" v={item.type} />
                <Row k="가격" v={won(item.price)} />
              </dl>
              <Link className={s.link} href="/artist/goods">재고·상품 페이지</Link>
            </div>
          </div>
        </section>
        <section className={s.card} aria-label="판매와 뽑기">
          <h3>판매와 뽑기</h3>
          <div className={`${s.stats} ${s.stats3}`}>
            <Stat k="온라인 판매" v={`${sales.qty}개`} />
            <Stat k="온라인 재고" v={`${item.onlineStock - newQty}개`} />
            <Stat k="뽑기 배치" v={`${item.cityBought}개`} />
          </div>
          <p className={s.muted}>서울시가 {item.cityBought}개를 사서 가게 뽑기에 넣었습니다. 손님이 가게에서 정한 금액 이상 사면 뽑기 1회를 받습니다.</p>
        </section>
      </div>
      <div className={s.col}>
        <section className={s.card} aria-label="판매액">
          <div className={s.cardHead}>
            <h3>{quarter.label} 판매액</h3>
            <Link className={s.link} href="/artist/settle">정산 보기</Link>
          </div>
          <dl className={s.rows}>
            <Row k="온라인 판매액" v={won(sales.amount)} />
          </dl>
        </section>
        <Applications artist={artist} live={live} />
      </div>
    </div>
  );
}

function Applications({ artist, live }: { artist: Artist; live: LiveState | null }) {
  const local = readJson<MyApplication[]>(useStored(APPS_KEY), []).filter((p) => p.id.startsWith(artist.id));
  const list = applicationsOf(artist, local, live);
  return (
    <section className={s.card} aria-label="다음 분기 신청">
      <div className={s.cardHead}>
        <h3>{nextQuarter.label} 신청</h3>
        <Link className={s.link} href="/artist/apply">신청하기</Link>
      </div>
      {list.length ? (
        <ul className={s.list}>
          {list.map((p) => (
            <li key={p.id}>
              <span>
                {p.title ?? (p.alleyId ? alleyById(p.alleyId)?.name : "상품")}
                <small>{p.track ? trackLabel[p.track] : "굿즈"} · 심사 <span className={s.nowrap}>{nextQuarter.review}</span></small>
              </span>
              <span><Tag tone={p.status === "통과" ? "inverse" : "accent"}>{p.status}</Tag></span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.body}>아직 낸 신청이 없습니다. 전시는 {nextQuarter.start}에 시작합니다.</p>
      )}
    </section>
  );
}
