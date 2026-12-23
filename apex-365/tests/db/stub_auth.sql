-- Giả lập phần Supabase cung cấp sẵn, chỉ dùng cho kiểm thử trên PostgreSQL thường.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, password text, raw_user_meta_data jsonb not null default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
-- Supabase mặc định cấp quyền bảng cho cả anon và authenticated; migration phải tự thu lại.
alter default privileges in schema public grant all on tables to anon, authenticated;
