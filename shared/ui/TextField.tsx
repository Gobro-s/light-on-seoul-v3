import { useId, type ComponentProps } from "react";
import s from "./ui.module.css";

type Props = { label: string; hint?: string; error?: string } & ComponentProps<"input">;

/** 입력 예시는 placeholder에, 입력 중에도 필요한 안내는 라벨 옆 hint에 표시합니다. */
export function TextField({ label, hint, error, id, ...rest }: Props) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={s.field}>
      <label htmlFor={fid} className={s.fieldLabel}>
        {label}
        {hint && <span className={s.fieldHint}>{hint}</span>}
      </label>
      <input id={fid} className={s.input} aria-invalid={!!error} aria-describedby={error ? fid + "-e" : undefined} {...rest} />
      {error && <span id={fid + "-e"} className={s.fieldError}>{error}</span>}
    </div>
  );
}
