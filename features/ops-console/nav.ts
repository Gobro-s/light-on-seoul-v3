import type { WebNavItem } from "@/shared/ui";

export const opsNav: readonly WebNavItem[] = [
  { label: "오늘", href: "/ops", icon: "홈" },
  { label: "공모 심사", href: "/ops/applications", icon: "신청" },
  { label: "작가·참가비", href: "/ops/artists", icon: "작가" },
  { label: "고보판·장비", href: "/ops/gobo", icon: "조명" },
  { label: "QR 집계", href: "/ops/scans", icon: "QR" },
  { label: "주문·정산", href: "/ops/orders", icon: "정산" },
  { label: "뽑기 재고", href: "/ops/gacha", icon: "뽑기" },
];
