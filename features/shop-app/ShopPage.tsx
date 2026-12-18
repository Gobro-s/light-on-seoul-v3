"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { alleyById, shopById, type Alley, type Shop } from "@/entities/bonseon/data";
import { useLive, type LiveState } from "@/shared/demo/live";
import { BottomNav, Header, Page, type NavTab } from "@/shared/ui";
import { keys, useHydrated, useStored } from "./store";
import s from "./shop.module.css";

// ponytail: 설계서 탭은 「전시」「리포트」인데 shared/ui 아이콘에 그 이름이 없어 「작품」「운영 리포트」로 둠(공용 요청). 아이콘이 생기면 두 이름만 바꾼다.
export const shopTabs = [
  ["홈", "/shop"],
  ["뽑기", "/shop/gacha"],
  ["작품", "/shop/exhibit"],
  ["운영 리포트", "/shop/report"],
  ["마이", "/shop/my"],
] as const satisfies readonly NavTab[];
type Tab = (typeof shopTabs)[number][0];

export type ShopCtx = {
  shop: Shop;
  alley: Alley;
  /** 시연 상태. 처음 읽기 전에는 null */
  live: LiveState | null;
  /** 지급 직후 받은 상태를 다음 읽기 전까지 먼저 보여 준다 */
  setLive: (state: LiveState) => void;
  /** 뽑기 기준 금액(마이에서 바꾼 값, 없으면 처음 값) */
  threshold: number;
  /** 이번 분기 지급 수 */
  given: number | null;
  /** 남은 재고 = 처음 재고 - 시연 중 지급분 */
  stock: number | null;
};

/** 상인 화면 틀. 고른 가게가 없으면 입장 화면으로 보낸다 */
export function ShopPage({ title, tab, back, children }: { title: string; tab: Tab; back?: boolean; children: (ctx: ShopCtx) => ReactNode }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const shopId = useStored(keys.shop);
  const shop = shopId ? shopById(shopId) : undefined;
  const thresholdRaw = useStored(keys.threshold(shop?.id ?? "none"));
  const polled = useLive();
  const [pushed, setPushed] = useState<{ state: LiveState; before: number } | null>(null);

  useEffect(() => {
    if (hydrated && !shop) router.replace("/shop/login");
  }, [hydrated, shop, router]);

  // 2초 읽기가 따라잡기 전(revision이 작음)에는 방금 받은 상태를 쓴다. 운영사가 reset 하면 revision이 처음보다 작아져 읽은 값을 쓴다
  const showPushed = pushed && (!polled || (polled.revision < pushed.state.revision && polled.revision >= pushed.before));
  const live = showPushed ? pushed.state : polled;

  let body: ReactNode = <p className={s.muted}>가게 정보를 불러오는 중입니다.</p>;
  if (shop) {
    const given = live ? (live.gachaGiven[shop.id] ?? shop.givenThisQuarter) : null;
    const saved = Number(thresholdRaw);
    body = children({
      shop,
      alley: alleyById(shop.alleyId)!,
      live,
      setLive: (state) => setPushed({ state, before: live?.revision ?? 0 }),
      threshold: saved > 0 ? saved : shop.gachaThreshold,
      given,
      stock: given === null ? null : shop.gachaStock - (given - shop.givenThisQuarter),
    });
  }

  return (
    <Page header={<Header title={title} back={back} />} nav={<BottomNav tabs={shopTabs} active={tab} />}>
      <div className={s.screen}>{body}</div>
    </Page>
  );
}
