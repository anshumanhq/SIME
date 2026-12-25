#!/usr/bin/env bash
set -euo pipefail

echo "=== SIME Database Bootstrap ==="

if [ -f ".env.local" ]; then
  set -a
  # shellcheck disable=SC1091
  source .env.local
  set +a
fi

if command -v npx >/dev/null 2>&1; then
  echo "Pushing Supabase migrations..."
  npx supabase db push
else
  echo "Error: npx not found. Install Node.js 20+."
  exit 1
fi

echo "=== Database Bootstrap Complete ==="