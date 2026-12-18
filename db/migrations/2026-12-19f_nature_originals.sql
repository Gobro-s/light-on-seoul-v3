-- 자연 테마 첫 여섯 작품(w001~w006)에 팀원이 받은 원화를 건다(12-19). 파일은 public/s/art/nature.
-- 2026-12-19_bonseon.sql 다음에 실행한다. 되돌리기: 맨 아래 주석.
update artworks set image_url = '/s/art/nature/01-fern.webp'    where code = 'w001';
update artworks set image_url = '/s/art/nature/02-stream.webp'  where code = 'w002';
update artworks set image_url = '/s/art/nature/03-bamboo.webp'  where code = 'w003';
update artworks set image_url = '/s/art/nature/04-cosmos.webp'  where code = 'w004';
update artworks set image_url = '/s/art/nature/05-ginkgo.webp'  where code = 'w005';
update artworks set image_url = '/s/art/nature/06-deer.webp'    where code = 'w006';
-- 되돌리기: update artworks set image_url = '/s/art/0' || substr(code, 4, 1) || '.jpg' where code in ('w001','w002','w003','w004','w005','w006');
