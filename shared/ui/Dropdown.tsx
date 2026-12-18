"use client";
import { useId, useState } from "react";
import { Dialog } from "./Dialog";
import { Icon } from "./icons";
import s from "./ui.module.css";

type Option<T extends string = string> = T | { value: T; label: string };
const itemOf = <T extends string>(o: Option<T>) => (typeof o === "string" ? { value: o, label: o } : o);

/** 바텀시트 안 고르기 목록. 한 줄에 하나, 고른 줄은 굵게. 예: <OptionList options={["추천순", "낮은 가격순"]} value={order} onPick={setOrder} /> */
export function OptionList<T extends string>({ options, value, onPick }: { options: readonly Option<T>[]; value?: string; onPick: (value: T) => void }) {
  return (
    <ul className={s.optionList}>
      {options.map(itemOf).map((o) => (
        <li key={o.value}>
          <button type="button" aria-pressed={o.value === value} onClick={() => onPick(o.value)}>{o.label}</button>
        </li>
      ))}
    </ul>
  );
}

type Props = {
  label?: string;
  options: readonly Option[];
  value?: string;
  defaultValue?: string;
  id?: string;
  disabled?: boolean;
  "aria-label"?: string;
  /** 고른 값. 기기 select와 같은 모양(e.target.value)으로 부른다 */
  onChange?: (e: { target: { value: string } }) => void;
};

/** 고르기. 칸을 누르면 바텀시트에서 고릅니다. 예: <Dropdown label="가게 종류" options={["음식점", "카페"]} /> */
export function Dropdown({ label, options, value, defaultValue, id, disabled, onChange, "aria-label": ariaLabel }: Props) {
  const auto = useId();
  const fid = id ?? auto;
  const [own, setOwn] = useState(defaultValue ?? (options[0] && itemOf(options[0]).value));
  const [open, setOpen] = useState(false);
  const current = value ?? own;
  const shown = options.map(itemOf).find((o) => o.value === current)?.label ?? "";
  const title = label ?? ariaLabel ?? "고르기";
  const field = (
    <>
      <button
        type="button" id={fid} className={`${s.select} ${s.selectButton}`} disabled={disabled}
        aria-haspopup="dialog" aria-label={`${title}: ${shown}`} onClick={() => setOpen(true)}
      >
        <span>{shown}</span>
        <Icon name="아래" size={20} />
      </button>
      <Dialog sheet open={open} title={title} onClose={() => setOpen(false)}>
        <OptionList
          options={options} value={current}
          onPick={(v) => { setOwn(v); setOpen(false); if (v !== current) onChange?.({ target: { value: v } }); }}
        />
      </Dialog>
    </>
  );
  if (!label) return field;
  return (
    <div className={s.field}>
      <label htmlFor={fid} className={s.fieldLabel}>{label}</label>
      {field}
    </div>
  );
}
