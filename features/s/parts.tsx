"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, type ReactNode } from "react";
import { alleys } from "@/entities/bonseon/data";
import { BottomNav, Chip, Header, Icon, Page, type IconName, type NavTab } from "@/shared/ui";
import { useCart } from "./store";
import s from "./s.module.css";

export const citizenTabs = [
  ["지도", "/s"],
  ["작품", "/s/works"],
  ["구매", "/s/market"],
  ["가게", "/s/shops"],
  ["마이", "/s/my"],
] as const satisfies readonly NavTab[];

/** 시민 앱 화면 틀: 머리줄(오른쪽 장바구니) + 아래 탭. PC에서는 Page가 넓혀 준다 */
export function CitizenPage({ title, tab, back = false, children }: { title: string; tab?: IconName; back?: boolean; children: ReactNode }) {
  return (
    <Page wide header={<Header title={title} back={back} end={<CartLink />} />} nav={<BottomNav tabs={citizenTabs} active={tab} />}>
      <div className={s.root}>{children}</div>
    </Page>
  );
}

function CartLink() {
  const count = (useCart() ?? []).reduce((n, l) => n + l.qty, 0);
  return (
    <Link href="/s/cart" className={s.cartLink} aria-label={count ? `장바구니 ${count}개` : "장바구니"}>
      <Icon name="구매" />
      {count > 0 && <span className={s.cartCount}>{count}</span>}
    </Link>
  );
}

/** 정사각 그림. 시연 그림이 작아 화면에서 늘려 보인다 */
/** priority: 첫 화면에 바로 보이는 큰 그림. 다른 그림보다 먼저 받는다(나머지는 스크롤해 보일 때 받는다) */
export function Thumb({ src, alt = "", size, round = false, priority = false }: { src: string; alt?: string; size?: number | "list"; round?: boolean; priority?: boolean }) {
  const fixedSize = size === "list" ? "var(--list-thumb-size)" : size;
  return (
    <span className={`${s.thumb} ${round ? s.thumbRound : ""}`} style={fixedSize ? { width: fixedSize, height: fixedSize } : undefined}>
      <Image src={src} alt={alt} fill priority={priority} sizes={size === "list" ? "72px" : size ? `${size}px` : "(min-width: 900px) 25vw, 50vw"} />
    </span>
  );
}

export function ArtistProfile({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={s.artist}>
      <span className={s.avatar}><Icon name="마이" /></span>
      <div>
        <b>{name}</b>
        {children}
      </div>
    </div>
  );
}

/** 골목 고르기 칩 줄. 위에 「테마」 라벨, 칩은 테마 이름만. value "all" = 전체 */
export function AlleyChips({ value, onChange, all = true }: { value: string; onChange: (id: string) => void; all?: boolean }) {
  const labelId = useId();
  return (
    <div className={s.chipField} role="group" aria-labelledby={labelId}>
      <span id={labelId} className={s.chipLabel}>테마</span>
      <div className={s.chips}>
        {all && (
          <Chip selected={value === "all"} onClick={() => onChange("all")}>
            전체
          </Chip>
        )}
        {alleys.map((a) => (
          <Chip key={a.id} selected={value === a.id} onClick={() => onChange(a.id)}>
            {a.tag}
          </Chip>
        ))}
      </div>
    </div>
  );
}

/** 수량 고르기. 예: <Qty value={2} max={5} onChange={setQty} /> */
export function Qty({ value, max, onChange, min = 1 }: { value: number; max: number; onChange: (n: number) => void; min?: number }) {
  return (
    <div className={s.qty} role="group" aria-label="수량">
      <button type="button" aria-label="하나 빼기" disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <output aria-live="polite">{value}개</output>
      <button type="button" aria-label="하나 더하기" disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}
