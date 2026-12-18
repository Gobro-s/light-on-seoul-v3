"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icons";
import s from "./ui.module.css";

/** 가운데 팝업. sheet면 화면 아래에서 올라오는 바텀시트. open을 바꾸면 열리고 닫힙니다. 바깥이나 Esc, ×로 닫으면 onClose.
 *  예: <Dialog open={open} title="할인 코드 사용" onClose={() => setOpen(false)}>…</Dialog> */
export function Dialog({ open, title, onClose, sheet = false, children }: { open: boolean; title: string; onClose: () => void; sheet?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className={sheet ? `${s.dialog} ${s.sheet}` : s.dialog} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className={s.dialogHead}>
        <h2>{title}</h2>
        <button type="button" className={s.dialogClose} aria-label="닫기" onClick={onClose}><Icon name="닫기" /></button>
      </div>
      <div className={s.dialogBody}>{children}</div>
    </dialog>
  );
}
