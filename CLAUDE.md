# Light On Seoul 작업 안내

@AGENTS.md

2026 서울 야간경제 활성화 해커톤, 팀 makenew 5명. 본선 2026년 12월 18일(금) 오후 ~ 19일(토) 아침.

## 먼저 읽을 것

- 문서 순서는 `README.md`에 있습니다.
- 화면을 만들기 전: `docs/컴포넌트_라이브러리.md`, `docs/역할별_화면과_권한.md`
- 데이터를 다루기 전: `docs/DB_표구조.md`, `docs/API_명세서.md`
- 바뀐 기획은 `AGENTS.md` 아래쪽에 있습니다. `docs/`는 예전 셔터 기획 기준이라 다르면 `AGENTS.md`와 `db/schema.sql`이 맞습니다.
- 회의에서 정한 것은 `docs/회의_1217_안건.md`의 결정 칸이 다른 문서보다 우선합니다.

## 규칙

- 폴더는 FSD(`docs/아키텍처.md` 4장). 페이지(`app/`)는 조립만, 로직은 `features/`.
- 공용 모양은 `shared/ui`에서 불러 씁니다. 색·글자 값은 `shared/ui/tokens.css`에만 둡니다(디자인 확정 전이라 바뀔 수 있음).
- 모든 화면은 휴대폰과 PC에서 모두 맞아야 합니다.
- 사용자에게 보이는 글은 한국어, -습니다체. 입력 예시는 칸 안이 아니라 칸 이름 옆에 "예: 홍길동".
- 비밀 키(Supabase 서버 키, Claude API 키)는 커밋하지 않습니다. `.env.local`에만 둡니다.
- DB를 고치면 `npm run db:check`.
