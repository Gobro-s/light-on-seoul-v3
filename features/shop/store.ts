"use client";

import { useSyncExternalStore } from "react";

// 기준 금액·지급 기록·재고 요청은 공유 상태(/api/live)에 둔다. 어느 가게인지는 로그인 계정이 정한다(ShopPage)

function everySecond(cb: () => void) {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
}
/** 지금 시각(초). 1초마다 다시 그린다. 장비가 바꾸는 작품을 기기끼리 맞추려고 벽시계를 쓴다 */
export function useNowSec() {
  return useSyncExternalStore(
    everySecond,
    () => Math.floor(Date.now() / 1000),
    () => 0,
  );
}
