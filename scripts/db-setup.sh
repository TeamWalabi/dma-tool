#!/bin/sh
# Prepares the Supabase database for the DMA tool. Run it with:
#
#   docker compose run --rm db-setup
#
# 1. Applies every SQL file in drizzle/migrations/ that has not been applied
#    yet, in order, each in its own transaction. Applied files are recorded in
#    dma_meta.applied_migrations, so running this again is safe.
# 2. If ADMIN_EMAIL is set: puts that address on the invitation list and, once
#    an account with that address exists, gives it the admin role.
#
# Needs DATABASE_URL (the Postgres connection string of the Supabase project).
set -eu

: "${DATABASE_URL:?Set DATABASE_URL in .env (Supabase: Connect > Session pooler connection string)}"
MIGRATIONS_DIR="${MIGRATIONS_DIR:-/migrations}"

run_psql() {
  psql "$DATABASE_URL" -X -q -v ON_ERROR_STOP=1 "$@"
}

run_psql -c "
  set client_min_messages = warning;
  create schema if not exists dma_meta;
  revoke all on schema dma_meta from public;
  create table if not exists dma_meta.applied_migrations (
    name text primary key,
    applied_at timestamptz not null default now()
  );"

echo "Migrations:"
for file in $(cd "$MIGRATIONS_DIR" && ls ./*.sql | sort); do
  name=$(basename "$file")
  applied=$(run_psql -tA -v name="$name" <<'SQL'
select count(*) from dma_meta.applied_migrations where name = :'name';
SQL
)
  if [ "$applied" = "1" ]; then
    echo "  already applied  $name"
    continue
  fi
  echo "  applying         $name"
  run_psql --single-transaction \
    -c "set local client_min_messages = warning" \
    -f "$MIGRATIONS_DIR/$name" \
    -c "insert into dma_meta.applied_migrations(name) values ('$name')"
done

if [ -n "${ADMIN_EMAIL:-}" ]; then
  echo "Administrator ${ADMIN_EMAIL}:"
  run_psql -tA -v email="$ADMIN_EMAIL" <<'SQL'
insert into public.dma_invitations(email) values (lower(trim(:'email'))) on conflict do nothing;
insert into public.user_roles(user_id, role)
  select id, 'admin' from auth.users where lower(email) = lower(trim(:'email'))
  on conflict do nothing;
select case
  when exists (select 1 from auth.users where lower(email) = lower(trim(:'email')))
    then '  invited and admin role granted.'
  else '  invited. Create the account in the app, then run this command once more to grant the admin role.'
end;
SQL
else
  echo "ADMIN_EMAIL is not set: no administrator was invited."
fi
echo "Done."
