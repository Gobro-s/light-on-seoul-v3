"use client";

import Image from "next/image";
import { useState } from "react";
import { Button, Tag } from "@/shared/ui";
import { sendLive, type LiveState } from "@/shared/demo/live";
import { alleyById, devices, won, type Artist, type Work } from "@/entities/bonseon/data";
import { myGoods, myWorks, salesOf } from "../model";
import { ArtistShell } from "./Shell";
import { Row, Stat } from "./parts";
import { Qr } from "./Qr";
import s from "../artist.module.css";

/** 5-4 내 작품(전시 작가). 굿즈 작가가 열면 상품 화면을 그린다 */
export function Works() {
  return <ArtistShell title="내 작품" active="작품">{body}</ArtistShell>;
}

/** 5-4 내 상품(굿즈 작가) */
export function Goods() {
  return <ArtistShell title="내 상품" active="재고">{body}</ArtistShell>;
}

function body({ artist, live }: { artist: Artist; live: LiveState | null }) {
  return artist.kind === "goods" ? <GoodsList artist={artist} live={live} /> : myWorks(artist).map((w) => <WorkItem key={w.id} work={w} live={live} />);
}

function WorkItem({ work, live }: { work: Work; live: LiveState | null }) {
  const alley = alleyById(work.alleyId)!;
  const device = devices.find((d) => d.id === work.deviceId)!;
  const sales = salesOf(work.id, live);
  const edited = live?.workEdits[work.id];
  const saved = edited ?? work.description;
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    if (draft === null) return;
    setBusy(true);
    setError("");
    try {
      await sendLive({ type: "editWork", workId: work.id, description: draft });
      setDraft(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.cols}>
      <div className={s.col}>
        <section className={s.card} aria-label="작품">
          <div className={s.media}>
            <figure className={s.floor}>
              <Image src={work.image} alt={work.title} width={240} height={240} unoptimized />
              <figcaption>바닥에 비친 모습</figcaption>
            </figure>
            <div className={s.col}>
              <div className={s.cardHead}>
                <h3>「{work.title}」</h3>
                <Tag tone="accent">전시 중</Tag>
              </div>
              <dl className={s.rows}>
                <Row k="재료" v={work.medium} />
                <Row k="판" v={work.edition} />
                <Row k="자리" v={`${alley.name} 장비 ${device.no}번 · ${work.slot}번 칸`} />
                <Row k="판매가" v={work.price ? won(work.price) : "판매하지 않음"} />
              </dl>
            </div>
          </div>
          <div className={`${s.stats} ${s.stats3}`}>
            <Stat k="QR 스캔" v={live ? `${live.scans[work.id].toLocaleString("ko-KR")}회` : "…"} />
            <Stat k="팔린 수" v={`${sales.qty}점`} />
            <Stat k="판매액" v={won(sales.amount)} />
          </div>
        </section>
        <section className={s.card} aria-label="작품 설명">
          <div className={s.cardHead}>
            <h3>작품 설명</h3>
            {draft === null && <Button mode="outlined" size="small" border="round" onClick={() => setDraft(saved)}>설명 고치기</Button>}
          </div>
          {draft === null ? (
            <p className={s.body}>{saved}</p>
          ) : (
            <>
              <label className={s.label} htmlFor={`desc-${work.id}`}>설명<span className={s.hint}>예: 귀갓길 가로등 아래 고양이를 그렸습니다</span></label>
              <textarea id={`desc-${work.id}`} className={s.textarea} value={draft} onChange={(e) => setDraft(e.target.value)} />
              <div className={s.pair}>
                <Button mode="tonal" onClick={() => setDraft(null)}>그만두기</Button>
                <Button disabled={!draft.trim() || busy} onClick={save}>저장하기</Button>
              </div>
              {error && <p className={s.small} role="alert">{error}</p>}
            </>
          )}
          {edited && draft === null && <p className={s.small}>고친 설명은 시민이 QR로 여는 작품 페이지에 바로 보입니다.</p>}
        </section>
      </div>
      <div className={s.col}>
        <section className={s.card} aria-label="QR">
          <h3>작품 QR</h3>
          <Qr path={`/citizen/q/${work.id}`} label="시민이 보는 작품 페이지" />
          <p className={s.muted}>바닥 작품 속 QR과 같은 주소입니다. 작가 소개, 작품 설명, 구매로 이어집니다.</p>
        </section>
        <section className={s.card} aria-label="판매 내역">
          <h3>최근 주문</h3>
          <Orders lines={sales.lines} unit="점" />
        </section>
      </div>
    </div>
  );
}

function GoodsList({ artist, live }: { artist: Artist; live: LiveState | null }) {
  return myGoods(artist).map((item) => {
    const sales = salesOf(item.id, live);
    const stock = item.onlineStock - (sales.qty - item.onlineSold);
    return (
      <div key={item.id} className={s.cols}>
        <div className={s.col}>
          <section className={s.card} aria-label="상품">
            <div className={s.media}>
              <Image className={s.thumb} src={item.image} alt={item.name} width={400} height={300} unoptimized />
              <div className={s.col}>
                <h3>{item.name}</h3>
                <dl className={s.rows}>
                  <Row k="종류" v={item.type} />
                  <Row k="가격" v={won(item.price)} />
                </dl>
                <p className={s.body}>{item.description}</p>
              </div>
            </div>
            <div className={`${s.stats} ${s.stats3}`}>
              <Stat k="온라인 재고" v={`${stock}개`} />
              <Stat k="온라인 판매" v={`${sales.qty}개`} />
              <Stat k="뽑기 배치(서울시 구매)" v={`${item.cityBought}개`} />
            </div>
          </section>
        </div>
        <div className={s.col}>
          <section className={s.card} aria-label="상품 페이지">
            <h3>상품 페이지</h3>
            <Qr path={`/citizen/market/${item.id}`} label="시민이 보는 상품 페이지" />
            <p className={s.muted}>온라인 판매 수수료는 10%, 작가 몫은 90%입니다.</p>
          </section>
          <section className={s.card} aria-label="판매 내역">
            <h3>최근 주문</h3>
            <Orders lines={sales.lines} />
          </section>
        </div>
      </div>
    );
  });
}

export function Orders({ lines, unit = "개" }: { lines: ReturnType<typeof salesOf>["lines"]; unit?: string }) {
  if (!lines.length) return <p className={s.body}>아직 주문이 없습니다.</p>;
  return (
    <ul className={s.list}>
      {[...lines].reverse().map((l) => (
        <li key={l.orderId}>
          <span>
            {l.buyer} · {l.qty}{unit}
            <small>{l.at} · {l.orderId}</small>
          </span>
          <span>{won(l.qty * l.price)}</span>
        </li>
      ))}
    </ul>
  );
}
