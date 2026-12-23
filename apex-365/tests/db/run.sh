#!/usr/bin/env bash
# Dựng PostgreSQL tạm, chạy migration + seed rồi kiểm tra lược đồ, khoá ngoại và RLS. Không đụng tới database nào khác.
set -euo pipefail
cd "$(dirname "$0")/../.."
PGBIN=${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}
DIR=$(mktemp -d); PORT=${PGPORT_TEST:-55432}
RUN=(); if [ "$(id -u)" = 0 ]; then chown postgres "$DIR"; RUN=(runuser -u postgres --); fi
cleanup() { "${RUN[@]}" "$PGBIN/pg_ctl" -D "$DIR/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap cleanup EXIT
"${RUN[@]}" "$PGBIN/initdb" -D "$DIR/data" -U postgres -A trust -E UTF8 --locale=C >/dev/null
"${RUN[@]}" "$PGBIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR -c listen_addresses=127.0.0.1" -w start >/dev/null
export PGHOST=127.0.0.1 PGPORT=$PORT PGUSER=postgres
sql() { "$PGBIN/psql" -X -q -v ON_ERROR_STOP=1 -At "$@"; }
sql -f tests/db/stub_auth.sql
for f in supabase/migrations/*.sql; do sql -f "$f"; done
sql -f supabase/seed.sql; sql -f supabase/seed.sql # chạy hai lần phải an toàn
A=11111111-1111-4111-8111-111111111111; B=22222222-2222-4222-8222-222222222222
sql -c "insert into auth.users (id, email) values ('$A','a@test'), ('$B','b@test')"
as() { local u=$1; shift; { echo "set role authenticated; set request.jwt.claim.sub = '$u';"; cat; } | sql "$@"; }
FAIL=0; ok() { echo "  ✓ $1"; }; no() { echo "  ✗ $1"; FAIL=1; }
is() { [ "$2" = "$3" ] && ok "$1" || no "$1 (mong đợi $3, nhận $2)"; }
denied() { if as "$1" >/dev/null 2>&1; then no "$2"; else ok "$2"; fi; }

echo "Lược đồ khớp ứng dụng"
npx vite-node scripts/sample-rows.ts "$A" > "$DIR/rows.tsv"
while IFS=$'\t' read -r t row; do
  extra=$(sql -v r="$row" -v t="$t" <<<"select coalesce(string_agg(k, ','), '') from jsonb_object_keys(:'r'::jsonb) k where k not in (select column_name from information_schema.columns where table_schema='public' and table_name=:'t')")
  miss=$(sql -v r="$row" -v t="$t" <<<"select coalesce(string_agg(column_name, ','), '') from information_schema.columns where table_schema='public' and table_name=:'t' and not (:'r'::jsonb ? column_name)")
  [ -z "$extra$miss" ] || no "$t: thừa [$extra] thiếu [$miss]"
  as "$A" -v r="$row" <<<"insert into public.$t select * from jsonb_populate_record(null::public.$t, :'r'::jsonb);" || no "$t: không ghi được"
done < "$DIR/rows.tsv"
is "24 bảng nhận dữ liệu do ứng dụng tạo" "$(wc -l < "$DIR/rows.tsv" | tr -d ' ')" 24
is "Seed 81 bài hệ thống" "$(sql -c "select count(*) from public.knowledge_articles where user_id is null")" 81

echo "RLS"
LEAK=0; TABLES=$(cut -f1 "$DIR/rows.tsv")
for t in $TABLES; do
  n=$(as "$B" <<<"select count(*) from public.$t where user_id is not null"); LEAK=$((LEAK + n))
  n=$(as "$B" <<<"with u as (update public.$t set updated_at = now() where user_id = '$A' returning 1) select count(*) from u"); LEAK=$((LEAK + n))
  n=$(as "$B" <<<"with d as (delete from public.$t where user_id = '$A' returning 1) select count(*) from d"); LEAK=$((LEAK + n))
done
is "B không đọc, sửa, xoá được bản ghi nào của A (24 bảng)" "$LEAK" 0
is "A đọc được dữ liệu của mình" "$(as "$A" <<<"select count(*) from public.decisions")" 1
is "B đọc được bài hệ thống" "$(as "$B" <<<"select count(*) from public.knowledge_articles")" 81
denied "$B" "B không ghi được bản ghi mang tên A" <<<"insert into public.goals (id, user_id, title, horizon) values (gen_random_uuid(), '$A', 'x', 'year')"
PID=$(sql -c "select id from public.projects limit 1")
denied "$B" "B không gắn được tài sản vào dự án của A" <<<"insert into public.assets (id, title, asset_type, project_id) values (gen_random_uuid(), 'x', 'system', '$PID')"
is "Không sửa được bài hệ thống" "$(as "$A" <<<"with u as (update public.knowledge_articles set title='x' where user_id is null returning 1) select count(*) from u")" 0
denied "$A" "Không tạo được bài hệ thống giả" <<<"insert into public.knowledge_articles (slug, category_id, title) values ('fake','models','x')"
denied "$A" "Không sửa được danh mục" <<<"update public.knowledge_categories set name='x'"
ANON=0; for t in $TABLES knowledge_categories; do if sql -c "set role anon; select 1 from public.$t limit 1" >/dev/null 2>&1; then ANON=$((ANON+1)); fi; done
is "Khách chưa đăng nhập không truy cập được bảng nào" "$ANON" 0
is "Mọi bảng public đều bật RLS" "$(sql -c "select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and relkind='r' and not relrowsecurity")" 0

echo "Khoá ngoại"
as "$A" <<<"delete from public.projects"
is "Xoá dự án → xoá task" "$(sql -c "select count(*) from public.project_tasks")" 0
is "Xoá dự án → giữ tài sản, gỡ liên kết" "$(sql -c "select count(*) from public.assets where project_id is null and user_id='$A'")" 1
as "$A" <<<"delete from public.daily_sessions; delete from public.decisions; delete from public.ai_conversations"
is "Xoá phiên, quyết định, hội thoại → xoá bản ghi con" "$(sql -c "select (select count(*) from public.daily_tasks)+(select count(*) from public.daily_reflections)+(select count(*) from public.decision_outcomes)+(select count(*) from public.ai_messages)")" 0
sql -c "delete from auth.users where id='$A'"
is "Xoá tài khoản → xoá sạch dữ liệu" "$(sql -c "select (select count(*) from public.assets)+(select count(*) from public.goals)+(select count(*) from public.profiles)")" 0
[ $FAIL = 0 ] && echo "ĐẠT" || { echo "CÓ LỖI"; exit 1; }
