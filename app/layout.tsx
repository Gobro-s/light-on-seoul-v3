import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@/shared/ui/tokens.css";
import "./globals.css";
import { BackgroundLoad } from "@/shared/lib/BackgroundLoad";

const pretendard = localFont({
  src: [
    { path: "./fonts/Pretendard-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Pretendard-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Pretendard-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/Pretendard-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-pretendard",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Light On Seoul",
  description: "밤 골목을 비추는 빛의 길 작품과 문 연 가게",
  applicationName: "Light On Seoul",
  appleWebApp: { capable: true, title: "빛의 길", statusBarStyle: "default" }, // 아이폰·아이패드 홈 화면에서 앱처럼 연다
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={pretendard.variable}>
      <head>
        {/* KRDS 표준 서체. 못 받으면 같은 모양의 Pretendard(자체 파일)로 보인다 */}
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-gov-dynamic-subset.min.css" />
      </head>
      <body>
        {children}
        <BackgroundLoad />
      </body>
    </html>
  );
}
