import type { MetadataRoute } from "next";

// 설치형 앱(PWA). 휴대폰·폴더블·태블릿·PC 어디서나 홈 화면이나 앱 목록에 설치해 주소창 없이 연다.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Light On Seoul",
    short_name: "빛의 길",
    description: "밤 골목을 비추는 빛의 길 작품과 문 연 가게",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any", // 폴더블을 펼치거나 태블릿을 돌려도 따라간다
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
