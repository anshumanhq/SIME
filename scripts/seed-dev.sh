#!/usr/bin/env bash
set -euo pipefail

echo "=== SIME Dev Seed ==="

SEED_FILE="infra/supabase/seed.sql"

if [ ! -f "$SEED_FILE" ]; then
  echo "Error: $SEED_FILE not found. Complete P0-T05 first."
  exit 1
fi

if [ -f ".env.local" ]; then
  set -a
  # shellcheck disable=SC1091
  source .env.local
  set +a
fi

if [ -n "${DATABASE_URL:-}" ] && command -v psql >/dev/null 2>&1; then
  echo "Seeding database via psql..."
  psql "$DATABASE_URL" -f "$SEED_FILE"
elif command -v npx >/dev/null 2>&1; then
  echo "Seeding via Supabase CLI..."
  npx supabase db reset --no-seed
  psql "${DATABASE_URL:-postgresql://postgres:postgrespassword@localhost:5432/sime}" -f "$SEED_FILE"
else
  echo "Error: Set DATABASE_URL and ensure psql is installed."
  exit 1
fi

echo "=== Dev Seed Complete ==="