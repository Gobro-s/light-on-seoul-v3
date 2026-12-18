import Link from "next/link";
import s from "./page.module.css";

// 본선 화면 5개 고르기. 각 화면은 docs/본선_화면5개.md 의 주소에서 시작합니다.
const roles = [
  { href: "/city", name: "서울시", kind: "웹", text: "테마길 5곳과 공모, 골목 밤 매출과 QR 반응 리포트, 전시 확인서" },
  { href: "/ops", name: "운영사", kind: "웹", text: "공모 심사, 참가비와 고보판, QR 집계와 우수작가, 주문과 정산" },
  { href: "/citizen", name: "시민", kind: "앱", text: "테마길 지도, 바닥 작품 QR, 작품과 굿즈 구매(비회원 가능)" },
  { href: "/shop", name: "상인", kind: "웹앱", text: "뽑기 지급과 재고, 우리 골목 전시" },
  { href: "/artist", name: "신생작가", kind: "웹앱", text: "공모 신청, 내 작품 QR 스캔과 판매, 굿즈 등록과 정산" },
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
