import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "@/shared/ui/tokens.css";
import "./globals.css";
import { BackgroundLoad } from "@/shared/lib/BackgroundLoad";

// 서체 Noto Sans KR. 빌드 때 받아 이 사이트에서 내보낸다. 한글은 쓰는 글자 묶음만 그때그때 받고, 미리 받는 것은 라틴 묶음뿐이다
const noto = Noto_Sans_KR({ subsets: ["latin"], variable: "--font-noto", display: "swap" });

export const metadata: Metadata = {
  title: "Light On Seoul",
  description: "밤 골목을 비추는 빛의 길 작품과 문 연 가게",
  applicationName: "Light On Seoul",
  appleWebApp: { capable: true, title: "빛의 길", statusBarStyle: "default" }, // 아이폰·아이패드 홈 화면에서 앱처럼 연다
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={noto.variable}>
      <body>
        {children}
        <BackgroundLoad />
      </body>
    </html>
  );
}
