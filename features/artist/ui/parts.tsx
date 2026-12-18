import type { ReactNode } from "react";
import { look, Icon, type IconName } from "@/shared/ui";
import s from "../artist.module.css";

export function Section({ title, children, compact = false }: { title: string; children: ReactNode; compact?: boolean }) {
  return (
    <section className={`${look.stack} ${compact ? s.compactSection : ""}`} aria-label={title}>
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

export function Notice({ icon, children }: { icon?: IconName; children: ReactNode }) {
  return (
    <div className={`${look.notice} ${s.notice}`} role="status">
      {icon && <Icon name={icon} size={20} />}
      <div>{children}</div>
    </div>
  );
}
