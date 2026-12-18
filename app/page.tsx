import Link from "next/link";
import s from "./page.module.css";

// 시연 화면 고르기. 주소는 팀 구조도(FigJam)와 같다. 방문객(/s) 말고는 /login 을 거친다.
const roles = [
  { href: "/admin", name: "관리자 · 서울시", kind: "웹", text: "테마길 5곳과 공모, 골목 밤 매출과 QR 반응 리포트, 전시 확인서" },
  { href: "/admin/ops", name: "관리자 · 운영사", kind: "웹", text: "공모 심사, 참가비와 고보판, QR 집계와 우수작가, 주문과 정산" },
  { href: "/s", name: "방문객", kind: "앱", text: "테마길 지도, 바닥 작품 QR과 방문 확인 쿠폰, 작품과 굿즈 구매(로그인 없음)" },
  { href: "/shop", name: "가게", kind: "웹앱", text: "뽑기 지급과 재고, 우리 골목 전시" },
  { href: "/artist", name: "골목 전시 작가", kind: "웹앱", text: "공모 신청, 내 작품 QR 스캔과 판매, 정산" },
  { href: "/maker", name: "굿즈 작가", kind: "웹앱", text: "굿즈 공모 신청, 굿즈 재고와 판매, 정산" },
] as const;

export default function Home() {
  return (
    <div className={s.wrap}>
      <main className={s.inner}>
        <h1>Light On Seoul</h1>
        <p>시연할 화면을 고릅니다.</p>
        <div className={s.grid}>
          {roles.map((r) => (
            <Link key={r.href} href={r.href} className={s.card}>
              <b>
                {r.name}
                <small>{r.kind}</small>
              </b>
              <span>{r.text}</span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
