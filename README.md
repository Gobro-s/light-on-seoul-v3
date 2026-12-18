# Light On Seoul

2026 서울 야간경제 활성화 해커톤, 팀 makenew.
어두운 골목을 따라 관리자(서울시)가 설치한 가로등형 전시 장비가 "빛의 길"을 만들고, 공모로 뽑은 작가의 그림·영상을 비춥니다.
QR을 찍은 방문객에게는 작품, 작가 포트폴리오, 문 연 가게의 할인권이 보입니다. 화면은 방문객, 가게, 작가, 관리자로 나뉩니다.

할 일과 진행도는 `작업목록.md`, 기획 요약과 DB 규칙은 `AGENTS.md` 아래쪽에 있습니다. 표와 권한의 기준은 `db/schema.sql`입니다.

- Figma: https://www.figma.com/design/ImaFpmdUcvxNfbLcGgdtdU (라이브러리 페이지에 공용 컴포넌트)

## 시작

```bash
npm i
npm run dev          # http://localhost:3000/s/1 방문객 QR 화면, /ui 공용 컴포넌트
npm run db:check     # 표 구조와 권한 검사 (실제 DB에는 닿지 않음)
```

Supabase 키는 `.env.local`에만 둡니다(커밋 금지). 항목은 `.env.example`에 있고, 값은 고세훈에게 개인 메시지로 받습니다.

## 폴더 (FSD)

```
app/          페이지. 가져와서 배치만
features/     기능 하나에 폴더 하나 (ui, model, api). 기능끼리는 서로 가져오지 않음
entities/     여러 기능이 함께 쓰는 타입
shared/ui/    공용 컴포넌트와 tokens.css (Figma 라이브러리와 같은 이름)
shared/supabase/  Supabase 클라이언트 (브라우저, 서버, 관리자용)
db/           schema.sql, seed.sql, check.mjs, migrations/
```

| 기능 폴더 | 하는 일 | 담당 |
| --- | --- | --- |
| `auth` | 로그인 | 고세훈 |
| `coupon` | 방문객 QR 화면, 할인권, 방문 기록 | 고세훈 |
| `shop-open`, `shop-apply` | 지금 열어요, 가게 신청 | 고세훈 |
| `artwork-apply` | 작가 지원서 제출 | 고세훈 |
| `artwork-fit` | 가상 전시, 밝기 판정 | 김민재 |
| `lighting` | 송출 화면(장비 플레이어), 점등 순서 | 이채현 |
| `alley-map` | 진단 지도, 방문 기록 표시 | 이주원 |
| `admin-board` | 공모, 심사, 송출, 초기화 | 미정 |

`shared`, `entities`를 고칠 때는 먼저 알립니다.

## 함께 지킬 것

1. `main`에 바로 올리지 않고 브랜치에서 작업해 PR로 합칩니다.
2. 단추·칩 같은 공용 모양은 `shared/ui`에서 불러 씁니다. 화면 코드에 색·높이를 직접 쓰지 않습니다.
3. DB를 고치면 `npm run db:check`를 돌리고, 실제 Supabase에는 `db/migrations/`에 새 SQL을 만들어 실행합니다.
