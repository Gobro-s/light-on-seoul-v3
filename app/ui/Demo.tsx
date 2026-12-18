"use client";
import { useState } from "react";
import { Button, Dialog, Dropdown, Stepper, Tabs, TextField } from "@/shared/ui";

// /ui 목록에서 눌러 볼 수 있는 예시. 실제 화면 코드가 아닙니다.
export function Demo() {
  const [tab, setTab] = useState<"신청" | "신청 현황" | "가게 정보 수정">("신청");
  const [step, setStep] = useState(1);
  const [open, setOpen] = useState(false);
  return (
    <>
      <section>
        <h2>Tabs</h2>
        <Tabs items={["신청", "신청 현황", "가게 정보 수정"] as const} value={tab} onChange={setTab} />
      </section>
      <section>
        <h2>Stepper</h2>
        <Stepper steps={["가게 정보", "전시 공간", "할인 혜택"]} current={step} />
        <Button mode="neutral" size="small" onClick={() => setStep((step + 1) % 4)}>다음 단계</Button>
      </section>
      <section>
        <h2>TextField · Dropdown</h2>
        <TextField label="가게 이름" placeholder="예: 창동슈퍼" />
        <TextField label="영업 시작" type="time" defaultValue="19:30" />
        <TextField label="사용 확인 비밀번호 4자리" inputMode="numeric" maxLength={4} error="비밀번호가 맞지 않습니다" />
        <Dropdown label="가게 종류" options={["음식점", "카페", "소매점"]} />
      </section>
      <section>
        <h2>Dialog</h2>
        <Button onClick={() => setOpen(true)}>팝업 열기</Button>
        <Dialog open={open} title="할인 코드 사용" onClose={() => setOpen(false)}>
          <p>시장만두 · 만두 10% 할인</p>
          <TextField label="사용 확인 비밀번호 4자리" inputMode="numeric" maxLength={4} />
          <Button full onClick={() => setOpen(false)}>사용 완료</Button>
        </Dialog>
      </section>
    </>
  );
}
