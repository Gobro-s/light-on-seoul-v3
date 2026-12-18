"use client";
import { useEffect, useRef } from "react";
import { recordVisit } from "../api/coupons";
import { getDeviceId } from "../model/device";

/** 화면을 열 때 방문을 한 번 기록한다. 그리는 것은 없다. 기록이 실패해도 방문객 화면은 멈추지 않는다. */
export function VisitBeacon({ surfaceId }: { surfaceId: number }) {
  // 개발 모드(StrictMode)는 effect를 두 번 돌린다. 같은 화면에서 두 번 쌓여 동선이 부풀지 않게 막는다.
  const sent = useRef<number | null>(null);
  useEffect(() => {
    if (sent.current === surfaceId) return;
    sent.current = surfaceId;
    recordVisit(surfaceId, getDeviceId()).catch(err => console.warn("방문 기록 실패", err));
  }, [surfaceId]);
  return null;
}
