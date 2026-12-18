import Link from "next/link";
import { Icon, type IconName } from "./icons";
import s from "./ui.module.css";

// ponytail: Figma v2 탭 기준 임시 주소. 주소가 정해지면 여기만 고칩니다.
const TABS = {
  visitor:  [["지도", "/map"], ["가게", "/shops"], ["작품", "/works"], ["마이", "/me"]],
  merchant: [["지도", "/map"], ["신청", "/shop/apply"], ["가게", "/shop"], ["운영 리포트", "/shop/report"], ["마이", "/me"]],
  artist:   [["지도", "/map"], ["신청", "/artist"], ["작품", "/works"], ["마이", "/me"]],
} satisfies Record<string, [IconName, string][]>;

export type NavRole = keyof typeof TABS;

/** 하단 메뉴 한 칸: [아이콘 이름이자 글자, 주소] */
export type NavTab = readonly [IconName, string];

/** 역할별 하단 메뉴. active는 탭 이름, 탭에 없는 화면은 생략. 예: <BottomNav role="merchant" active="신청" />
 *  tabs를 주면 role 대신 그 목록을 씁니다(본선 화면은 각자 자기 탭 목록을 넘김). 예: <BottomNav tabs={citizenTabs} active="구매" /> */
export function BottomNav({ role = "visitor", tabs, active }: { role?: NavRole; tabs?: readonly NavTab[]; active?: IconName }) {
  return (
    <nav className={s.nav} aria-label="주 메뉴">
      {(tabs ?? TABS[role]).map(([name, href]) => (
        <Link key={name} href={href} className={s.navItem} aria-current={name === active ? "page" : undefined}>
          <Icon name={name} />
          {name}
        </Link>
      ))}
    </nav>
  );
}
