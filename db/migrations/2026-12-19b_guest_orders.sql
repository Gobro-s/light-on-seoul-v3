-- 비회원 구매: 받는 사람 연락처·주소와 배송 현황. 회원 가입 없이 산다(가입이 허들이라 12-19 결정).
-- 연락처·주소는 개인정보라 orders는 그대로 서버(서버 키)만 읽고 쓴다. 방문객은 주문 번호 + 연락처로 서버를 거쳐 조회한다.
-- 2026-12-19_bonseon.sql 다음에 실행한다. 되돌리기: 맨 아래 주석.
alter table orders
  add column phone    text,                    -- 숫자만. 예: 01012345678
  add column address  text,                    -- 받는 주소 한 줄
  add column status   text not null default '결제완료'
    check (status in ('결제완료', '배송준비', '배송중', '배송완료')),
  add column tracking text;                    -- 택배사와 송장 번호. 예: CJ대한통운 1234-5678-9012
-- 되돌리기: alter table orders drop column phone, drop column address, drop column status, drop column tracking;
