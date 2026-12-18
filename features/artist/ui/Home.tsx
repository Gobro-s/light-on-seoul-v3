"use client";

import Link from "next/link";
import { look, ListRow, Person, Tag } from "@/shared/ui";
import { themeOf, type LiveState } from "@/shared/demo/live";
import {
  alleyById,
  devicesOf,
  nextQuarter,
  quarter,
  ROTATE_MIN,
  SLOTS_PER_DEVICE,
  trackLabel,
  won,
  devices,
  type Artist,
} from "@/entities/bonseon/data";
import { applicationsOf, applyHref, myGoods, myWorks, rankOf, salesOf } from "../model";
import { ArtistShell } from "./Shell";
import { Row } from "./parts";
import s from "../artist.module.css";

export function Home() {
  return (
    <ArtistShell title="홈" active="홈">
      {({ artist, live }) => (
        <div className={`${s.home} ${s.homeStack}`}>
          <section className={look.card} aria-label="작가">
            <div className={look.cardHead}>
              <h3 className={look.h3}>작가</h3>
              <Tag tone="inverse">{artist.kind === "goods" ? "굿즈 작가" : trackLabel[artist.track!]}</Tag>
            </div>
            <Person name={artist.name}>
              <p className={look.caption}>{artist.kind === "goods" ? artist.field : `${quarter.label} 전시 중`}</p>
            </Person>
          </section>
          {artist.kind === "goods" ? <GoodsHome artist={artist} live={live} /> : <ExhibitHome artist={artist} live={live} />}
        </div>
      )}
    </ArtistShell>
  );
}

function ExhibitHome({ artist, live }: { artist: Artist; live: LiveState | null }) {
  const mine = myWorks(artist);
  const alley = alleyById(artist.alleyId!)!;
  const device = devices.find((d) => d.id === mine[0].deviceId)!;
  const line = devicesOf(alley.id);
  const scans = live?.scans ?? {};
  const myScans = mine.reduce((sum, w) => sum + (scans[w.id] ?? 0), 0);
  const rank = live ? rankOf(artist, scans) : null;
  const picked = live?.soloPicks.includes(artist.id);
  const sales = mine.map((w) => salesOf(w.id, live)).reduce((a, b) => ({ qty: a.qty + b.qty, amount: a.amount + b.amount }), { qty: 0, amount: 0 });
  const onSale = mine.filter((w) => w.price).length;

  return (
    <div className={s.cols}>
      <div className={s.homeStack}>
        <section className={look.card} aria-label="전시 자리">
          <div className={look.cardHead}>
            <h3 className={look.h3}>{alley.name}</h3>
            <Tag tone="accent">{alley.route}</Tag>
          </div>
          <p className={look.body}>테마 &quot;{themeOf(alley, live)}&quot;</p>
          <div className={s.alleyLine} role="img" aria-label={`장비 ${line.length}대 중 ${device.no}번`}>
            {line.map((d) => (
              <span key={d.id} className={`${s.dev} ${d.id === device.id ? s.devMine : ""}`} style={{ left: `${(d.positionM / alley.lengthM) * 100}%` }} />
            ))}
          </div>
          <div className={s.lineEnds}><span>0m</span><span>{alley.lengthM}m</span></div>
          <dl className={look.facts}>
            <Row k="내 자리" v={`장비 ${device.no}번`} />
            <Row k="골목 시작에서" v={`${device.positionM}m`} />
            <Row k="작품" v={`${mine.length}점`} />
          </dl>
          <p className={`${look.notice} ${s.rotation}`}>
            내 작품 {mine.length}점을 {ROTATE_MIN}분마다 바꿔 비춥니다.
            {mine.length < SLOTS_PER_DEVICE && " 남은 칸은 골목 테마와 QR 안내입니다."}
          </p>
        </section>

        <section className={look.card} aria-label="QR 스캔">
          <div className={look.cardHead}>
            <h3 className={look.h3}>내 작품 QR 스캔</h3>
            <Link className={look.more} href="/artist/works">작품 보기</Link>
          </div>
          <dl className={look.facts}>
            <Row k="이번 분기" v={live ? `${myScans.toLocaleString("ko-KR")}회` : "…"} />
            <Row k="골목 안 순위" v={rank ? `${rank.alleyRank}위 / ${rank.alleySize}명` : "…"} />
          </dl>
          <p className={look.notice}>같은 폰은 작품당 하루 1회만 셉니다.</p>
        </section>
      </div>

      <div className={s.homeStack}>
        <section className={look.card} aria-label="골목 개인전">
          <div className={look.cardHead}>
            <h3 className={look.h3}>골목 개인전</h3>
            {picked && <Tag tone="inverse">뽑힘</Tag>}
          </div>
          <p className={look.body}>
            {picked ? "우수작가로 뽑혔습니다. " : "QR 스캔 상위 작가는 우수작가로 뽑혀 "}
            <span className={s.nowrap}>{quarter.soloWeeks}</span>
            {picked ? `에 ${alley.name} 골목 전체를 작가님 작품으로 비춥니다.` : "에 골목 하나를 혼자 씁니다."}
          </p>
        </section>

        <section className={look.card} aria-label="판매">
          <div className={look.cardHead}>
            <h3 className={look.h3}>온라인 판매</h3>
            <Link className={look.more} href="/artist/settle">정산 보기</Link>
          </div>
          <dl className={look.facts}>
            <Row k="판매 중" v={onSale ? `${onSale}점` : "판매하지 않음"} />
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
      <div className={s.homeStack}>
        <section className={look.card} aria-label="내 상품">
          <div className={look.cardHead}>
            <h3 className={look.h3}>내 상품</h3>
            <Link className={look.more} href="/maker/goods">재고·상품 페이지</Link>
          </div>
          <ul className={look.rows}>
            <ListRow image={item.image} title={item.name} sub={item.type} end={won(item.price)} />
          </ul>
        </section>
        <section className={look.card} aria-label="판매와 뽑기">
          <h3 className={look.h3}>판매와 뽑기</h3>
          <dl className={look.facts}>
            <Row k="온라인 판매" v={`${sales.qty}개`} />
            <Row k="온라인 재고" v={`${item.onlineStock - newQty}개`} />
            <Row k="뽑기 배치" v={`${item.cityBought}개`} />
          </dl>
          <p className={look.caption}>서울시가 {item.cityBought}개를 사서 가게 뽑기에 넣었습니다. 손님이 가게에서 정한 금액 이상 사면 뽑기 1회를 받습니다.</p>
        </section>
      </div>
      <div className={s.homeStack}>
        <section className={look.card} aria-label="판매액">
          <div className={look.cardHead}>
            <h3 className={look.h3}>{quarter.label} 판매액</h3>
            <Link className={look.more} href="/maker/settle">정산 보기</Link>
          </div>
          <dl className={look.facts}>
            <Row k="온라인 판매액" v={won(sales.amount)} />
          </dl>
        </section>
        <Applications artist={artist} live={live} />
      </div>
    </div>
  );
}

function Applications({ artist, live }: { artist: Artist; live: LiveState | null }) {
  const list = applicationsOf(artist, artist.id, live);
  return (
    <section className={look.card} aria-label="다음 분기 신청">
      <div className={look.cardHead}>
        <h3 className={look.h3}>{nextQuarter.label} 신청</h3>
        <Link className={look.more} href={applyHref(artist)}>신청하기</Link>
      </div>
      {list.length ? (
        <ul className={look.rows}>
          {list.map((p) => (
            <ListRow key={p.id}
              title={p.title ?? (p.alleyId ? alleyById(p.alleyId)?.name : "상품")}
              sub={p.status === "통과" && p.fee > 0 ? (p.paid ? "참가비를 냈습니다. 계약이 끝났습니다." : <>선정되었습니다. 참가비 {won(p.fee)}을 내면 계약이 끝납니다. <Link href={`/artist/fee?app=${p.id}`}>참가비 내기</Link></>) : <>{p.track ? trackLabel[p.track] : "굿즈"} · 심사 <span className={s.nowrap}>{nextQuarter.review}</span></>}
              end={<Tag tone={p.status === "통과" ? "inverse" : "accent"}>{p.status}</Tag>}
            />
          ))}
        </ul>
      ) : (
        <p className={look.body}>아직 낸 신청이 없습니다. 전시는 {nextQuarter.start}에 시작합니다.</p>
      )}
    </section>
  );
}
