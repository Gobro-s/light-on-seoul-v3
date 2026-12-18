import { Tag } from "@/shared/ui";
import { isToday, scanLabel } from "../model/scan";
import type { Surface } from "../model/types";
import s from "./coupon.module.css";

/** 방문 확인 쿠폰. 작품 QR을 찍은 날짜·시각을 크게 보여 가게에서 "오늘 다녀감"을 확인한다. shop을 주면 그 가게 할인도 적는다. */
export function CouponTicket({ surface, scanAt, shop }: { surface: Surface; scanAt: Date; shop?: { name: string; discount: string | null } }) {
  return (
    <div className={s.ticket} role="group" aria-label="방문 확인 쿠폰">
      <div className={s.ticketTop}>
        <p className={s.ticketLabel}>
          Light On Seoul 방문 확인 쿠폰 {isToday(scanAt) && <Tag tone="inverse">오늘</Tag>}
        </p>
        <p className={s.ticketTime}>
          <time dateTime={scanAt.toISOString()}>{scanLabel(scanAt)}</time>
        </p>
        <p className={s.ticketSub}>작품 QR 스캔 · {surface.alley} 빛의 길 {surface.seq}번째{surface.artwork && ` · ${surface.artwork.title}`}</p>
      </div>
      <div className={s.ticketBottom}>
        {shop ? (
          <>
            <p className={s.ticketShop}>{shop.name}</p>
            <p className={s.ticketDiscount}>{shop.discount}</p>
          </>
        ) : (
          <p className={s.ticketSub}>아래 가게에서 이 쿠폰을 보여 주면 할인받을 수 있습니다.</p>
        )}
      </div>
    </div>
  );
}
