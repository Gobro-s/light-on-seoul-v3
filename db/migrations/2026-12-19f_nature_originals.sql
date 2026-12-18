-- 자연 테마 첫 여섯 작품(w001~w006)에 팀원이 받은 원화를 건다(12-19). 파일은 public/s/art/nature.
-- 2026-12-19_bonseon.sql 다음에 실행한다. 되돌리기: 맨 아래 주석.
update artworks set image_url = '/s/art/nature/01-fern.webp'    where code = 'w001';
update artworks set image_url = '/s/art/nature/02-stream.webp'  where code = 'w002';
update artworks set image_url = '/s/art/nature/03-bamboo.webp'  where code = 'w003';
update artworks set image_url = '/s/art/nature/04-cosmos.webp'  where code = 'w004';
update artworks set image_url = '/s/art/nature/05-ginkgo.webp'  where code = 'w005';
update artworks set image_url = '/s/art/nature/06-deer.webp'    where code = 'w006';
-- 되돌리기: update artworks set image_url = '/s/art/0' || substr(code, 4, 1) || '.jpg' where code in ('w001','w002','w003','w004','w005','w006');

-- 시연용 제목·설명·포트폴리오(그림을 보고 지은 더미, 12-19 사용자 요청). 값은 entities/bonseon/data.ts originals와 같다.
update artworks set title = '반딧불 고사리길', description = jsonb_build_object('ko', '방학천 둑길을 따라 걷다 보면 풀숲에서 반딧불 같은 불빛이 깜빡입니다. 김하린 작가는 고사리 잎이 소용돌이치는 길을 그려 역에서 집까지 가는 발밑에 작은 숲을 깔았습니다. 바닥에 비친 잎 사이로 걸으면 풀숲 한가운데를 지나는 기분이 듭니다.'), portfolio_url = '/demo/portfolio-a001.html' where code = 'w001';
update artworks set title = '밤 물길을 거슬러', description = jsonb_build_object('ko', '밤이 되면 방학천 물빛은 검푸르게 깊어집니다. 물살을 거슬러 오르는 붉은 물고기 두 마리는 늦은 귀갓길을 함께 걷는 사람들을 닮았습니다. 바닥에 흐르는 물결을 따라 걸으면 물고기와 같은 방향으로 집에 가게 됩니다.'), portfolio_url = '/demo/portfolio-a001.html' where code = 'w002';
update artworks set title = '보름달 대숲', description = jsonb_build_object('ko', '골목 끝 담장 너머로 보름달이 걸리는 밤이 있습니다. 김하린 작가는 대숲 사이로 비치는 달빛을 수묵처럼 번지게 그렸습니다. 서늘한 초록빛이 바닥에 깔리면 골목 끝이 조용한 대숲으로 바뀝니다.'), portfolio_url = '/demo/portfolio-a001.html' where code = 'w003';
update artworks set title = '코스모스 바람길', description = jsonb_build_object('ko', '가을밤 버스 정류장 옆 화단에는 코스모스가 바람에 한쪽으로 눕습니다. 작가는 꽃잎이 정류장에서 골목 안쪽으로 날아가는 길을 그렸습니다. 버스에서 내려 꽃잎이 흩날리는 쪽으로 걸으면 집으로 이어집니다.'), portfolio_url = '/demo/portfolio-a001.html' where code = 'w004';
update artworks set title = '은행잎 귀갓길', description = jsonb_build_object('ko', '늦가을 가로등 아래에는 은행잎이 금빛 강처럼 쌓입니다. 이하린 작가는 판화로 찍어 낸 은행잎을 겹겹이 이어 굽이치는 빛의 길을 만들었습니다. 어두운 바닥 위로 노란 길이 열리면 가로등 하나하나가 길잡이가 됩니다.'), portfolio_url = '/demo/portfolio-a002.html' where code = 'w005';
-- 되돌리기(제목·설명은 db/bonseon.sql 값으로): update artworks set portfolio_url = null where code in ('w001','w002','w003','w004','w005');
