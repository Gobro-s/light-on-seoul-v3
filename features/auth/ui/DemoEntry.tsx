// 시연 들어가기. 방문객 말고는 버튼을 누르면 그 역할의 시연 계정으로 바로 로그인한다(비밀번호 입력 없음).
import Link from "next/link";
import { demoSignIn } from "../api/actions";
import type { Role } from "../model/roles";
import s from "./demo.module.css";

const ROLES: { to: string; role: Role | null; name: string; kind: string; text: string }[] = [
  { to: "/admin", role: "admin", name: "관리자 · 서울시", kind: "웹", text: "테마길 5곳과 공모, 골목 밤 매출과 QR 반응 리포트, 전시 확인서" },
  { to: "/admin/ops", role: "admin", name: "관리자 · 운영사", kind: "웹", text: "공모 심사, 참가비와 고보판, QR 집계와 우수작가, 주문과 배송" },
  { to: "/s", role: null, name: "방문객", kind: "앱", text: "테마길 지도, 바닥 작품 QR과 방문 확인 쿠폰, 작품과 굿즈 구매" },
  { to: "/shop", role: "shop", name: "가게", kind: "웹앱", text: "뽑기 지급과 재고, 우리 골목 전시" },
  { to: "/artist", role: "artist", name: "골목 전시 작가", kind: "웹앱", text: "공모 신청, 내 작품 QR 스캔과 판매, 정산" },
  { to: "/maker", role: "maker", name: "굿즈 작가", kind: "웹앱", text: "굿즈 공모 신청, 굿즈 재고와 판매, 정산" },
];

/** 첫 화면: 역할을 골라 바로 시연 */
export function DemoHome() {
  return (
    <div className={s.wrap}>
      <main className={s.inner}>
        <h1>Light On Seoul</h1>
        <p>시연할 화면을 고릅니다.</p>
        <div className={s.grid}>
          {ROLES.map((r) => {
            const body = (
              <>
                <b>
                  {r.name}
                  <small>{r.kind}</small>
                </b>
                <span>{r.text}</span>
              </>
            );
            return r.role ? (
              <form key={r.to} action={demoSignIn} className={s.cell}>
                <input type="hidden" name="role" value={r.role} />
                <input type="hidden" name="to" value={r.to} />
                <button type="submit" className={s.card}>{body}</button>
              </form>
            ) : (
              <Link key={r.to} href={r.to} className={`${s.cell} ${s.card}`}>{body}</Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}

/** 로그인 화면의 시연 버튼: 가려던 화면의 역할로 바로 들어간다 */
export function DemoLoginButton({ role, next }: { role: Role; next: string | null }) {
  return (
    <form action={demoSignIn}>
      <input type="hidden" name="role" value={role} />
      <input type="hidden" name="to" value={next ?? ""} />
      <button type="submit" className={s.demoButton}>시연 계정으로 바로 들어가기</button>
    </form>
  );
}
