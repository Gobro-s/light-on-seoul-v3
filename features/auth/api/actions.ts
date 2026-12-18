"use server";
// 로그인, 회원가입, 로그아웃. 서버에서 처리해 세션 쿠키도 서버가 심는다.
import { redirect } from "next/navigation";
import { createAdminClient } from "@/shared/supabase/admin";
import { createClient } from "@/shared/supabase/server";
import { asRole, HOME, landingFor, SIGNUP_ROLES } from "../model/roles";

// email은 오류가 났을 때 칸에 다시 채우려고 돌려준다(React가 제출 뒤 칸을 비우므로).
export type FormState = { error: string; email?: string };

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const db = await createClient();
  const { data, error } = await db.auth.signInWithPassword({ email: text(form, "email"), password: String(form.get("password") ?? "") });
  if (error) return { error: "이메일이나 비밀번호가 맞지 않습니다.", email: text(form, "email") };
  const role = asRole(data.user.app_metadata?.role);
  if (!role) {
    await db.auth.signOut();
    return { error: "역할이 정해지지 않은 계정입니다. 관리자에게 문의해 주세요.", email: text(form, "email") };
  }
  redirect(landingFor(role, text(form, "next") || null));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const password = String(form.get("password") ?? "");
  const role = asRole(form.get("role"));
  if (!role || !(SIGNUP_ROLES as readonly string[]).includes(role)) return { error: "가입할 역할을 골라 주세요.", email };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "이메일 형식이 맞지 않습니다.", email };
  if (password.length < 8) return { error: "비밀번호는 8자 이상이어야 합니다.", email };

  // 역할은 서버 키로만 붙일 수 있다(사용자가 스스로 관리자가 되지 못하게)
  // shortcut: 이메일 확인 없이 바로 가입시킨다(시연용). 운영하면 확인 메일을 켠다.
  const { error } = await createAdminClient().auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role } });
  if (error) return { error: /already|registered|exists/i.test(error.message) ? "이미 가입한 이메일입니다." : "가입하지 못했습니다. 잠시 뒤 다시 해 주세요.", email };

  const db = await createClient();
  const signedIn = await db.auth.signInWithPassword({ email, password });
  if (signedIn.error) return { error: "가입은 됐지만 로그인하지 못했습니다. 로그인 화면에서 다시 해 주세요.", email };
  redirect(HOME[role]);
}

export async function signOut() {
  const db = await createClient();
  await db.auth.signOut();
  redirect("/login");
}

// 시연: 심사위원이 비밀번호 없이 버튼 하나로 각 역할 화면에 들어간다. 비밀번호(DEMO_PASSWORD)는 서버에만 있다.
// shortcut: 배포 주소를 아는 누구나 시연 관리자로 들어온다(시연 DB 전용). 실제 운영이면 이 함수와 버튼을 뺀다.
const DEMO_ACCOUNT = { admin: "admin", shop: "shop1", artist: "artist1", maker: "maker1" } as const;

export async function demoSignIn(form: FormData) {
  const role = asRole(form.get("role"));
  const password = process.env.DEMO_PASSWORD;
  if (!role || !password) redirect("/login");
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword({ email: `${DEMO_ACCOUNT[role]}@lightonseoul.test`, password });
  if (error) redirect("/login");
  redirect(landingFor(role, text(form, "to") || null));
}
