"use client";
import { useActionState, useState } from "react";
import { Button, Chip, TextField } from "@/shared/ui";
import { signUp, type FormState } from "../api/actions";
import { ROLE_NAME, SIGNUP_ROLES } from "../model/roles";
import s from "./auth.module.css";

/** 작가·굿즈 작가 회원가입. 관리자와 가게 계정은 여기서 만들지 않는다. */
export function SignupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signUp, { error: "" });
  const [role, setRole] = useState<(typeof SIGNUP_ROLES)[number]>("artist");
  return (
    <form action={action} className={s.form}>
      <fieldset className={s.fieldset}>
        <legend className={s.legend}>어떤 작가인가요?</legend>
        <div className={s.chips}>
          {SIGNUP_ROLES.map(r => (
            <Chip key={r} selected={role === r} onClick={() => setRole(r)}>{ROLE_NAME[r]}</Chip>
          ))}
        </div>
        <input type="hidden" name="role" value={role} />
      </fieldset>
      <TextField label="이메일" placeholder="예: hong@example.com" name="email" type="email" defaultValue={state.email} key={state.email} autoComplete="email" required />
      <TextField label="비밀번호" hint="8자 이상" name="password" type="password" autoComplete="new-password" minLength={8} required />
      {state.error && <p role="alert" className={s.error}>{state.error}</p>}
      <Button type="submit" full disabled={pending}>{pending ? "가입 중" : "가입하기"}</Button>
    </form>
  );
}
