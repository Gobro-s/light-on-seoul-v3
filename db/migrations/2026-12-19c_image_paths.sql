-- 공개 그림 폴더 이름을 주소와 맞춤(public/citizen → public/s). 이미 넣은 본선 시연 데이터의 그림 경로를 바꾼다.
-- /citizen/ 으로 시작하는 줄이 없으면 아무것도 바뀌지 않는다. 2026-12-19_bonseon.sql 다음에 실행한다.
update artworks set image_url = replace(image_url, '/citizen/', '/s/') where image_url like '/citizen/%';
update goods    set image_url = replace(image_url, '/citizen/', '/s/') where image_url like '/citizen/%';
-- 되돌리기: 위 두 줄에서 '/citizen/'과 '/s/'를 서로 바꿔 실행
