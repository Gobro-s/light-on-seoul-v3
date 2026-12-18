-- 2026-12-18_light_works.sql 다음에 실행한다. 조명 설치는 작가가 아니라 관리자(서울시)가 하므로 작품 종류에서 '조명'을 뺀다.
update artworks set medium = '이미지' where medium = '조명';
alter table artworks drop constraint artworks_medium_check;
alter table artworks add constraint artworks_medium_check check (medium in ('이미지', '영상'));
