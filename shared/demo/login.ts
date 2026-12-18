"use client";
// 팀 로그인(/login)으로 들어온 계정을 시연 데이터의 가게·작가에 잇는다. 역할 확인은 proxy.ts가 이미 했다.
import { useEffect, useState } from "react";
import { createClient } from "@/shared/supabase/client";

export type Login = { email: string; role: string | null; /** 이메일 앞말 끝 숫자. 예: shop3@… → 3, 없으면 1 */ no: number };

/** 로그인한 계정. undefined = 읽는 중, null = 로그인 안 함 */
export function useLogin() {
  const [login, setLogin] = useState<Login | null | undefined>(undefined);
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      const u = data.user;
      setLogin(u ? { email: u.email ?? "", role: (u.app_metadata?.role as string) ?? null, no: Number(/(\d+)@/.exec(u.email ?? "")?.[1] ?? 1) } : null);
    });
  }, []);
  return login;
}

export async function logout() {
  await createClient().auth.signOut();
  location.assign("/login"); // eslint-disable-line @next/next/no-location-assign-relative-destination -- 로그아웃 뒤 화면 상태를 비우려고 새로 연다
}
