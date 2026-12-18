-- 2026-12-18b 다음에 실행한다. 작품마다 작가 포트폴리오 주소(웹 또는 관리자가 올린 PDF)를 둔다.
alter table artworks add column portfolio_url text check (portfolio_url ~ '^(https://|/)');
grant update (portfolio_url) on artworks to authenticated;
create policy admin_portfolio on artworks for update using (auth_role() = 'admin');
update artworks set portfolio_url = '/demo/portfolio-1.html' where id = 1;
update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/png', 'video/mp4', 'application/pdf'] where id = 'artworks';
