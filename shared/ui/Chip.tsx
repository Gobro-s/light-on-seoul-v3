import type { ComponentProps } from "react";
import s from "./ui.module.css";

/** 필터 칩. selected면 배경·글자색이 바뀝니다. 예: <Chip selected={k === "all"} onClick={...}>전체</Chip> */
export function Chip({ selected = false, children, className, ...rest }: { selected?: boolean } & ComponentProps<"button">) {
  return (
    <button type="button" aria-pressed={selected} className={[s.chip, className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </button>
  );
}
