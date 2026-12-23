#!/usr/bin/env bash
# Chế độ Supabase trên trình duyệt: PostgreSQL thật + migration thật + RLS thật. Auth và REST được giả lập (fake-supabase.mjs).
set -euo pipefail
cd "$(dirname "$0")/../.."
export PGPORT_TEST=${PGPORT_TEST:-55433}
source tests/db/pg.sh
PSQL="$PGBIN/psql" node tests/e2e/cloud.mjs
