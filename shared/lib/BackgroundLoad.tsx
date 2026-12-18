"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const MAX_PREFETCH = 40; // shortcut: 한 화면에서 미리 받는 다른 화면 수 상한. 서버 호출이 늘면 줄일 것

/**
 * 보이는 화면을 먼저 그린 뒤, 브라우저가 쉴 때 나머지를 백그라운드에서 병렬로 받아 둔다.
 * - 아직 안 받은 그림(next/image의 lazy): 낮은 우선순위로 지금 받기 시작한다. 스크롤하면 이미 와 있다.
 * - 화면 안 링크가 가리키는 다른 화면: 미리 받아 둔다. 누르면 바로 열린다.
 * 탭·목록이 바뀌어 새로 생긴 그림과 링크도 따라 받는다. 데이터 절약 모드면 하지 않는다.
 */
export function BackgroundLoad() {
  const router = useRouter();
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const done = new Set<string>();
    const idle = (fn: () => void) =>
      "requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 300);

    const run = () => {
      document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
        if (img.complete) return;
        img.fetchPriority = "low";
        img.loading = "eager";
      });
      for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')) {
        if (done.size >= MAX_PREFETCH) break;
        const href = a.getAttribute("href")!;
        if (done.has(href) || a.target || a.hasAttribute("download")) continue;
        done.add(href);
        router.prefetch(href, { kind: "full" }); // 뼈대만이 아니라 화면 데이터까지
      }
    };

    let pending = 0;
    const schedule = () => {
      if (pending) return;
      pending = 1;
      idle(() => {
        pending = 0;
        run();
      });
    };
    // 첫 화면 그림이 다 온 뒤(load) 시작해 첫 화면과 다투지 않는다
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    const watch = new MutationObserver(schedule);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("load", schedule);
      watch.disconnect();
    };
  }, [router]);
  return null;
}
