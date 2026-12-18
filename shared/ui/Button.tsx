import Link from "next/link";
import type { ComponentProps } from "react";
import s from "./ui.module.css";

type Look = {
  mode?: "filled" | "outlined" | "neutral" | "tonal" | "text";
  size?: "large" | "medium" | "small";
  full?: boolean;
};

export type ButtonProps = Look & ComponentProps<"button"> & { href?: undefined };
export type LinkButtonProps = Look & ComponentProps<typeof Link>;

const cls = ({ mode = "filled", size = "medium", full }: Look, extra?: string) =>
  [s.button, s[mode], s[size], full && s.full, extra].filter(Boolean).join(" ");

/** href가 있으면 링크, 없으면 단추. 예: <Button mode="outlined" size="large" full>다음</Button> */
export function Button(props: ButtonProps | LinkButtonProps) {
  const { mode, size, full, className, ...rest } = props;
  const c = cls({ mode, size, full }, className);
  if ("href" in rest && rest.href !== undefined) return <Link className={c} {...(rest as ComponentProps<typeof Link>)} />;
  return <button type="button" className={c} {...(rest as ComponentProps<"button">)} />;
}
