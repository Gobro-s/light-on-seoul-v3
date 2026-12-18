<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Light On Seoul: 바뀐 기획 (2026-12-18 기준, 코드를 쓰기 전에 읽을 것)

`docs/`의 문서는 예전 "셔터 작품" 기획 기준이라 아래와 다르면 **이 글과 `db/schema.sql`이 맞습니다.**

- 셔터는 없습니다. 가게는 문을 열어 참여합니다(지금 열어요, 할인권, 굿즈 뽑기).
- 어두운 골목 하나가 전시장입니다. **관리자(서울시)**가 골목을 따라 가로등형 전시 장비를 설치해 "빛의 길"을 만듭니다.
  - 장비 하나 = `surfaces` 한 줄 = QR 하나(`/s/{id}`). `seq`는 골목 안 순서(큰길 쪽이 1).
- 공모는 관리자만 엽니다. 종류는 "전시"(골목 전시 작가)와 "굿즈"(굿즈 작가, 역할 maker) 둘입니다.
- 작가는 **지원서 제출만** 합니다(작품 그림 또는 영상 + 포트폴리오 주소). 서버 주소 하나를 거쳐 `submit_application`으로 저장합니다.
  작가 페이지의 나머지(공모 목록, 내 지원 상태, 송출 위치)는 모두 읽기입니다.
- **송출은 관리자만** 합니다. 선정된 작품을 장비에 거는 것이 `confirm_fit`이고, 관리자가 아니면 DB가 거절합니다.
- 작품 종류(`artworks.medium`)는 "이미지"와 "영상" 둘뿐입니다. 영상이면 `video_url`이 있어야 합니다.
- 작가 포트폴리오는 내용을 DB에 담지 않고 주소(`artworks.portfolio_url`)만 둡니다. 작가가 배포한 웹 주소, 또는 PDF를 관리자가 올린 주소입니다. 관리자만 고칩니다.
- 방문객은 로그인하지 않습니다. QR을 찍으면 송출 중인 작품, 작가 포트폴리오 링크, 걸어서 5분 안의 문 연 가게 할인권이 보입니다.
  기기 번호는 localStorage `los-device-id`이고, 찍을 때마다 `record_visit`으로 방문이 쌓여 관리자가 `alley_flows()`로 골목 사이 동선을 봅니다.

## DB를 고칠 때
- `db/schema.sql`, `db/seed.sql`을 고치고 `npm run db:check`로 검사합니다.
- 이미 돌고 있는 Supabase에는 `db/migrations/`에 날짜순 SQL을 새로 만들어 SQL Editor에서 실행합니다. 지난 migration 파일은 고치지 않습니다.
