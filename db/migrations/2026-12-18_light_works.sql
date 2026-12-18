-- 이미 schema.sql을 실행한 Supabase에 한 번 붙여 실행한다. 새로 만드는 DB는 schema.sql만 실행하면 된다.
-- 가로등형 빛 작품: 작품 종류(조명·이미지·영상), 영상 주소, 빛의 길 순서. 면 종류(벽·바닥)는 없앤다.
alter table artworks add column medium text not null default '이미지' check (medium in ('조명', '이미지', '영상'));
alter table artworks add column video_url text check (medium <> '영상' or video_url is not null);
update artworks set medium = '영상', video_url = '/art/art2.mp4' where id = 2;
update artworks set medium = '조명' where id = 3;

alter table surfaces add column seq int;
update surfaces set seq = (id - 1) % 3 + 1;
alter table surfaces alter column seq set not null, add check (seq > 0), add unique (alley, seq);
alter table surfaces drop column kind;

update storage.buckets set file_size_limit = 52428800, allowed_mime_types = array['image/jpeg', 'image/png', 'video/mp4'] where id = 'artworks';
