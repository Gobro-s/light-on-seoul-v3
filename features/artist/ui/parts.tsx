import type { ReactNode } from "react";
import { look, Icon, type IconName } from "@/shared/ui";
import s from "../artist.module.css";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={look.stack} aria-label={title}>
      <h2 className={look.h2}>{title}</h2>
      <div className={look.card}>{children}</div>
    </section>
  );
}

export function Choice({ on, onClick, title, lines }: { on: boolean; onClick: () => void; title: string; lines: string[] }) {
  return (
    <button type="button" className={s.choice} aria-pressed={on} onClick={onClick}>
      <span className={s.choiceText}>
        <b>{title}</b>
        {lines.map((l) => <span key={l}>{l}</span>)}
      </span>
      <span className={s.check}><Icon name="완료" size={16} /></span>
    </button>
  );
}

export function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

export function Notice({ icon = "완료", children }: { icon?: IconName; children: ReactNode }) {
  return (
    <div className={`${look.notice} ${s.notice}`} role="status">
      <Icon name={icon} size={20} />
      <div>{children}</div>
    </div>
  );
}
