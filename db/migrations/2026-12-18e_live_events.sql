-- 본선 시연 화면 5개(서울시·운영사·시민·상인·작가)가 같이 보는 상태.
-- 주문·QR 스캔·뽑기·심사·우수작가를 일어난 순서대로 한 줄씩 쌓고, 서버(/api/live)가 다시 계산한다.
-- Supabase SQL Editor에 붙여 한 번 실행한다(팀 DB에는 12-18 23:40 실행함).
create table if not exists live_events (
  id    bigint generated always as identity primary key,
  at    timestamptz not null default now(),
  event jsonb not null
);
-- 정책을 두지 않아 방문객·로그인 사용자는 못 읽고 못 쓴다. 서버의 비밀 키만 닿는다.
alter table live_events enable row level security;
revoke all on live_events from anon, authenticated;
