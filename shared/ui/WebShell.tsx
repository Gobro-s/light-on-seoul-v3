"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { logout } from "@/shared/demo/login";
import { Icon, type IconName } from "./icons";
import s from "./web.module.css";

export type WebNavItem = { label: string; href: string; icon: IconName };

/** 서울시·운영사 웹 화면 틀. 1024px 이상은 왼쪽 메뉴 + 본문, 좁으면 위쪽 가로 메뉴.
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
  // 좁은 폭(가로 메뉴)에서 지금 메뉴가 화면 밖이면 가운데로 넘긴다
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const item = nav?.querySelector('[aria-current="page"]');
    if (!nav || !item || nav.scrollWidth <= nav.clientWidth) return;
    const n = nav.getBoundingClientRect();
    const i = item.getBoundingClientRect();
    nav.scrollLeft += i.left - n.left - (n.width - i.width) / 2;
  }, [active]);
  return (
    <div className={s.shell}>
      <aside className={s.side}>
        <Link href="/" className={s.brand}>
          <b>Light On Seoul</b>
          <small>{who}</small>
        </Link>
        <nav ref={navRef} className={s.nav} aria-label={`${who} 메뉴`}>
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className={s.navItem} aria-current={item.href === active ? "page" : undefined}>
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
