# Dựng PostgreSQL tạm trong thư mục riêng, chạy migration và seed; tự dọn khi thoát. Dùng bằng lệnh source.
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
