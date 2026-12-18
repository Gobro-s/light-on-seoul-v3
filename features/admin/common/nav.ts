import type { WebNavItem } from "@/shared/ui";

/** 서울시 웹 메뉴. 설계서 docs/본선_화면/1_서울시.md 1-1~1-5 */
export const cityNav: readonly WebNavItem[] = [
  { label: "한눈에 보기", href: "/admin", icon: "홈" },
  { label: "테마길", href: "/admin/map", icon: "지도" },
  { label: "테마와 공모", href: "/admin/calls", icon: "신청" },
  { label: "리포트", href: "/admin/records", icon: "운영 리포트" },
  { label: "전시 확인서", href: "/admin/exhibits", icon: "문서" },
  { label: "운영사 화면", href: "/admin/ops", icon: "다음" },
];

export const who = "서울시";
