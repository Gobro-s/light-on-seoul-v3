import type { Shop } from "./types";

export const NEARBY_MINUTES = 5;
export const NEARBY_COUNT = 3;

/** 걸어서 5분 안의 문 연 할인 가게 3곳. 같은 골목을 먼저, 그다음 가까운 순서. (요구사항 V-2) */
export function pickNearbyShops(shops: Shop[], alley: string): Shop[] {
  return shops
    .filter(s => s.open && s.discount && s.minutes <= NEARBY_MINUTES)
    .sort((a, b) => Number(b.alley === alley) - Number(a.alley === alley) || a.minutes - b.minutes || a.id - b.id)
    .slice(0, NEARBY_COUNT);
}
