import s from "./ui.module.css";

/** 단계 표시. current는 0부터. 예: <Stepper steps={["가게 정보", "전시 공간", "할인 혜택"]} current={1} /> */
export function Stepper({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <ol className={s.steps}>
      {steps.map((label, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li key={label} className={s.step} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            <span className={s.dot}>{i + 1}</span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
