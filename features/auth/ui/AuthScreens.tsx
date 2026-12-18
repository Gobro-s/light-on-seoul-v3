import Link from "next/link";
import { Header, Page } from "@/shared/ui";
import { getMe } from "../api/me";
import { requiredRole, ROLE_NAME } from "../model/roles";
import { DemoLoginButton } from "./DemoEntry";
import { LoginForm } from "./LoginForm";
import { LogoutButton } from "./LogoutButton";
import { SignupForm } from "./SignupForm";
import s from "./auth.module.css";

/** 로그인 화면. 주소의 ?next=를 읽으므로 페이지에서 Suspense로 감싼다. */
export async function LoginScreen({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const to = typeof next === "string" ? next : null;
  const demoRole = to ? requiredRole(to) : null;
  return (
    <Page header={<Header title="로그인" />}>
      {demoRole ? <DemoLoginButton role={demoRole} next={to} /> : <p className={s.muted}><Link href="/">시연 화면 고르기</Link></p>}
      <LoginForm next={to} />
      <p className={s.muted}>작가이신가요? <Link href="/signup">작가 회원가입</Link></p>
    </Page>
  );
}

export function SignupScreen() {
  return (
    <Page header={<Header title="작가 회원가입" back />}>
      <SignupForm />
      <p className={s.muted}>이미 가입하셨나요? <Link href="/login">로그인</Link></p>
    </Page>
  );
}

/** 역할별 첫 화면의 머리. 누가 로그인했는지와 로그아웃. 각 역할 화면을 만들면 그 화면 위에 둔다. */
export async function MeBar() {
  const me = await getMe();
  if (!me) return null;
  return (
    <div className={s.meBar}>
      <span>{me.role ? ROLE_NAME[me.role] : "역할 없음"} · {me.email}</span>
      <LogoutButton />
    </div>
  );
}

export function AuthLoading() {
  return <Page header={<Header title="Light On Seoul" />}><p>불러오고 있습니다.</p></Page>;
}

/** 역할별 첫 화면 자리. 그 역할의 기능을 만들면 이 자리를 그 기능 화면으로 바꾼다. */
export function RoleHome({ title, next }: { title: string; next: string }) {
  return (
    <Page header={<Header title={title} />}>
      <MeBar />
      <p className={s.muted}>{next}</p>
    </Page>
  );
}
