"use client";

import { useSyncExternalStore } from "react";

/** 방문객 화면 언어. 한국어(ko)와 영어(en) 둘. 이 기기(localStorage)에만 둔다 */
export type Lang = "ko" | "en";

const KEY = "los-lang";
const listeners = new Set<() => void>();

// 구독 함수는 컴포넌트 밖에 둔다(다시 그릴 때마다 감시를 새로 달지 않게)
function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}

/** 고른 적이 없으면 휴대폰 언어를 따른다: 한국어가 아니면 영어(외국인 관람객이 QR을 찍자마자 영어로 본다) */
function read(): Lang {
  const saved = localStorage.getItem(KEY);
  if (saved === "ko" || saved === "en") return saved;
  return navigator.language.toLowerCase().startsWith("ko") ? "ko" : "en";
}

export function setLang(lang: Lang) {
  localStorage.setItem(KEY, lang);
  listeners.forEach((l) => l());
}

/** 지금 언어. 서버 그림과 첫 화면은 한국어, 브라우저에서 바로 바뀐다 */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => "ko");
}

/** 글 짝 고르기. 예: const t = useT(); t("지도", "Map"). en이 비면(DB에 영어가 없는 글) 한국어를 그대로 */
export function useT() {
  const lang = useLang();
  return (ko: string, en?: string | null) => (lang === "en" && en ? en : ko);
}
