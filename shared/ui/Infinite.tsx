"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Skeleton, SkeletonCard } from "./Skeleton";

/** 목록 끝에 다가가면(300px 앞) 한 번 onMore를 부른다. 그동안 다음 묶음 자리에 skeleton을 보인다 */
function More({ onMore, shape }: { onMore: () => void; shape: "row" | "card" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && onMore(), { rootMargin: "300px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [onMore]);
  return (
    <div ref={ref} role="status" aria-label="더 불러오는 중" style={{ display: "grid", gap: 12, marginTop: 12 }}>
      {shape === "card" ? <SkeletonCard /> : <Skeleton h={72} />}
      {shape === "card" ? null : <Skeleton h={72} />}
    </div>
  );
}

/**
 * 무한 스크롤. 처음엔 page개만 그리고, 끝에 다가가면 page개씩 더 그린다(그림도 그만큼만 받는다).
 * resetKey(골목·검색어 등)가 바뀌면 처음 묶음으로 돌아간다.
 * 예: const [count, more] = useInfinite(list.length, 10, alley); list.slice(0, count).map(...); {more}
 */
export function useInfinite(total: number, page: number, resetKey = "", shape: "row" | "card" = "row"): [number, ReactNode] {
  const [state, setState] = useState({ key: resetKey, count: page });
  const count = state.key === resetKey ? state.count : page;
  const more =
    count < total ? <More key={count} shape={shape} onMore={() => setState({ key: resetKey, count: count + page })} /> : null;
  return [Math.min(count, total), more];
}
