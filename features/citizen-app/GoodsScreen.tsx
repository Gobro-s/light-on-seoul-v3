"use client";

import Link from "next/link";
import { useState } from "react";
import { COMMISSION, artistById, goods, goodsById, shops, won } from "@/entities/bonseon/data";
import { thresholdOf, useLive } from "@/shared/demo/live";
import { Button } from "@/shared/ui";
import { CitizenPage, Qty, Thumb } from "./parts";
import { addToCart, maxQty, useCart } from "./store";
import s from "./citizen.module.css";

/** 굿즈 상세: 온라인 일반 판매, 가게 뽑기 안내 */
export function GoodsScreen({ goodsId }: { goodsId: string }) {
  const item = goodsById(goodsId)!;
  const artist = artistById(item.artistId)!;
  const inCart = (useCart() ?? []).find((l) => l.id === item.id)?.qty ?? 0;
  const max = maxQty(item.id) - inCart;
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const live = useLive();
  const minThreshold = Math.min(...shops.map((sh) => thresholdOf(sh, live)));

  return (
    <CitizenPage title="굿즈" tab="구매" back>
      <div className={s.workLayout}>
        <div className={s.workArt}>
          <Thumb src={item.image} alt={item.name} />
        </div>
        <div className={s.workInfo}>
          <section className={s.titleBlock}>
            <h2 className={s.h2}>{item.name}</h2>
            <p className={s.sub}>
              {artist.name} · {item.type}
            </p>
          </section>

          <section className={s.card} aria-labelledby="buy">
            <div className={s.priceRow}>
              <b id="buy" className={s.price}>
                {won(item.price)}
              </b>
              <Qty value={qty} max={Math.max(1, max)} onChange={setQty} />
            </div>
            <Button
              size="large"
              full
              disabled={max < 1}
              onClick={() => {
                addToCart(item.id, qty, maxQty(item.id));
                setQty(1);
                setAdded(true);
              }}
            >
              {max < 1 ? "더 담을 수 없습니다" : `장바구니에 담기 · ${won(item.price * qty)}`}
            </Button>
            {added && (
              <p className={s.notice}>
                장바구니에 담았습니다.{" "}
                <Link href="/citizen/cart" className={s.inlineLink}>
                  장바구니 보기
                </Link>
              </p>
            )}
            <p className={s.caption}>결제 금액의 {Math.round((1 - COMMISSION) * 100)}%는 작가에게 갑니다.</p>
          </section>

          <section className={s.card} aria-labelledby="about">
            <h3 id="about" className={s.h3}>
              상품 설명
            </h3>
            <p className={`${s.body} ${s.lines}`}>{item.description.replaceAll(". ", ".\n")}</p>
          </section>

          <section className={s.card} aria-labelledby="gacha">
            <div className={s.cardHead}>
              <h3 id="gacha" className={s.h3}>
                가게 뽑기
              </h3>
              <Link className={s.more} href="/citizen/shops">
                참여 가게 {shops.length}곳
              </Link>
            </div>
            <p className={`${s.body} ${s.lines}`}>
              {`가게에서 일정 금액 이상 사면 뽑기로도 받을 수 있습니다.\n가게마다 ${won(minThreshold)}부터 정해 두었습니다.`}
            </p>
          </section>

          <section className={s.card} aria-labelledby="maker">
            <h3 id="maker" className={s.h3}>
              작가
            </h3>
            <div className={s.artist}>
              <span className={s.initial} aria-hidden="true">
                {artist.name.slice(-2)}
              </span>
              <div>
                <b>{artist.name}</b>
                <p className={s.caption}>굿즈 작가 · {artist.field}</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <section aria-labelledby="others">
        <div className={s.cardHead}>
          <h3 id="others" className={s.h3}>
            다른 굿즈
          </h3>
          <Link className={s.more} href="/citizen/market">
            모두 보기
          </Link>
        </div>
        <div className={s.strip}>
          {goods
            .filter((g) => g.id !== item.id)
            .slice(0, 6)
            .map((g) => (
              <Link key={g.id} href={`/citizen/market/${g.id}`} className={s.tile}>
                <Thumb src={g.image} />
                <b>{g.name}</b>
                <span>{won(g.price)}</span>
              </Link>
            ))}
        </div>
      </section>
    </CitizenPage>
  );
}
