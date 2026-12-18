"use client";
import { useActionState } from "react";
import { Button, TextField } from "@/shared/ui";
import { signIn, type FormState } from "../api/actions";
import s from "./auth.module.css";

/** 이메일·비밀번호 로그인. 성공하면 서버가 역할별 첫 화면으로 보낸다. */
export function LoginForm({ next }: { next: string | null }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, { error: "" });
  return (
    <form action={action} className={s.form}>
      <input type="hidden" name="next" value={next ?? ""} />
      <TextField label="이메일" placeholder="예: artist1@lightonseoul.test" name="email" type="email" defaultValue={state.email} key={state.email} autoComplete="email" required />
      <TextField label="비밀번호" name="password" type="password" autoComplete="current-password" required />
      {state.error && <p role="alert" className={s.error}>{state.error}</p>}
      <Button type="submit" full disabled={pending}>{pending ? "로그인 중" : "로그인"}</Button>
    </form>
  );
}
