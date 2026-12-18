import { isToday, scanLabel } from "@/shared/demo/scan";
import { Tag } from "./Tag";
import s from "./coupon.module.css";

/** 방문 확인 쿠폰. 작품 QR을 찍은 날짜·시각을 크게 보여 가게에서 "오늘 다녀감"을 확인한다. shop을 주면 그 가게 할인도 적는다.
 *  예: <CouponTicket where="창동 골목 1 빛의 길 1번째 · 작품 1" scanAt={new Date()} /> */
export function CouponTicket({ where, scanAt, shop }: { where: string; scanAt: Date; shop?: { name: string; discount: string | null } }) {
  return (
    <div className={s.ticket} role="group" aria-label="방문 확인 쿠폰">
      <div className={s.ticketTop}>
        <p className={s.ticketLabel}>
          Light On Seoul 방문 확인 쿠폰 {isToday(scanAt) && <Tag tone="inverse">오늘</Tag>}
        </p>
        <p className={s.ticketTime}>
          <time dateTime={scanAt.toISOString()}>{scanLabel(scanAt)}</time>
        </p>
        <p className={s.ticketSub}>작품 QR 스캔 · {where}</p>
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
