import { BottomNav, Button, Chip, Header, Icon, Page, Skeleton, SkeletonCard, Tag } from "@/shared/ui";
import { Demo } from "./Demo";
import s from "./page.module.css";

// 컴포넌트 목록. Figma 라이브러리 페이지와 같은 순서입니다. 새 컴포넌트를 만들면 여기에도 놓습니다.
const MODES = ["filled", "outlined", "neutral", "tonal", "text"] as const;
const SIZES = ["large", "medium", "small"] as const;
const ICONS = ["지도", "가게", "작품", "마이", "신청", "운영 리포트", "이전", "아래", "닫기", "완료"] as const;

export default function UiPage() {
  return (
    <Page header={<Header title="컴포넌트 목록" back />} nav={<BottomNav role="merchant" active="신청" />}>
      <div className={s.list}>
      <section>
        <h2>Button</h2>
        {MODES.map((mode) => (
          <div key={mode} className={s.row}>
            <code>{mode}</code>
            {SIZES.map((size) => <Button key={size} mode={mode} size={size}>{size}</Button>)}
          </div>
        ))}
        <Button size="large" full>full · 할인 코드 받기</Button>
      </section>
      <section>
        <h2>Skeleton</h2>
        <div style={{ display: "grid", gap: 12, maxWidth: 320 }}>
          <Skeleton w="60%" h={24} />
          <SkeletonCard />
        </div>
      </section>
      <section>
        <h2>Chip</h2>
        <div className={s.row}><Chip selected>전체</Chip><Chip>광역 서울사랑</Chip><Chip>도봉사랑</Chip></div>
      </section>
      <section>
        <h2>Tag</h2>
        <div className={s.row}><Tag>미확인</Tag><Tag tone="accent">가능</Tag><Tag tone="muted">마감</Tag><Tag tone="inverse">전시 확정</Tag></div>
      </section>
      <section>
        <h2>Icon</h2>
        <div className={s.row}>{ICONS.map((n) => <span key={n} className={s.icon}><Icon name={n} />{n}</span>)}</div>
      </section>
      <Demo />
      <section>
        <h2>BottomNav · Page</h2>
        <p>role=&quot;merchant&quot; active=&quot;신청&quot;. 휴대폰은 아래, PC는 왼쪽. 화면 전체는 Page가 감쌉니다.</p>
      </section>
      </div>
    </Page>
  );
}
