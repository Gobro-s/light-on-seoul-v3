import type { WebNavItem } from "@/shared/ui";

export const opsNav: readonly WebNavItem[] = [
  { label: "오늘", href: "/admin/ops", icon: "홈" },
  { label: "공모 심사", href: "/admin/applications", icon: "신청" },
  { label: "작가·참가비", href: "/admin/artists", icon: "작가" },
  { label: "고보판·장비", href: "/admin/control", icon: "조명" },
  { label: "QR 집계", href: "/admin/scans", icon: "QR" },
  { label: "주문·정산", href: "/admin/orders", icon: "정산" },
  { label: "뽑기 재고", href: "/admin/goods", icon: "뽑기" },
  { label: "서울시 화면", href: "/admin", icon: "다음" },
];
