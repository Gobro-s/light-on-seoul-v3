"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { logout } from "@/shared/demo/login";
import { Icon, type IconName } from "./icons";
import s from "./web.module.css";

export type WebNavItem = { label: string; href: string; icon: IconName };

/** 서울시·운영사 웹 화면 틀. 1024px 이상은 왼쪽 메뉴 + 본문, 좁으면 위쪽 줄의 햄버거 단추로 메뉴 목록을 연다.
 *  예: <WebShell who="서울시" nav={cityNav} active="/admin" title="한눈에 보기" actions={<Button>…</Button>}>…</WebShell> */
export function WebShell({ who, nav, active, title, actions, children }: {
  /** 머리 이름표. 예: 서울시, 운영사 */
  who: string;
  nav: readonly WebNavItem[];
  /** 지금 메뉴의 href */
  active: string;
  /** 본문 제목 */
  title: string;
  /** 제목 오른쪽 자리(단추 등) */
  actions?: ReactNode;
  children: ReactNode;
}) {
  // 좁은 폭에서 햄버거로 여는 메뉴. 메뉴를 고르거나 Esc를 누르면 닫는다
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden"; // 열린 동안 뒤 화면은 스크롤하지 않는다
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);
  return (
    <div className={s.shell}>
      <aside className={s.side} data-open={open || undefined}>
        <div className={s.bar}>
          <Link href="/" className={s.brand}>
            <b>Light On Seoul</b>
            <small>{who}</small>
          </Link>
          <button
            type="button"
            className={s.burger}
            aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
            aria-expanded={open}
            aria-controls="web-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
        <nav id="web-nav" className={s.nav} aria-label={`${who} 메뉴`}>
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={s.navItem}
              aria-current={item.href === active ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <Icon name={item.icon} size={22} />
              {item.label}
            </Link>
          ))}
          <button type="button" className={`${s.navItem} ${s.logout}`} onClick={logout}>
            <Icon name="닫기" size={22} />
            로그아웃
          </button>
        </nav>
      </aside>
      <div className={s.main}>
        <header className={s.head}>
          <h1>{title}</h1>
          {actions ? <div className={s.actions}>{actions}</div> : null}
        </header>
        {children}
      </div>
    </div>
  );
}
