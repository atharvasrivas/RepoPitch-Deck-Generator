#!/usr/bin/env bash
# Dumps the RepoPitch Supabase database to ./backups/<timestamp>.sql.gz
# Usage: SUPABASE_DB_URL="postgresql://postgres:<password>@db.<ref>.supabase.co:5432/postgres" ./scripts/backup-db.sh
# Schedule it (cron, GitHub Actions) for automated backups. Keep the last 14 files.
set -euo pipefail
: "${SUPABASE_DB_URL:?Set SUPABASE_DB_URL (Supabase > Project Settings > Database > Connection string)}"
mkdir -p backups
out="backups/repopitch-$(date -u +%Y%m%dT%H%M%SZ).sql.gz"
pg_dump "$SUPABASE_DB_URL" --no-owner --schema=public --schema=auth | gzip > "$out"
ls -1t backups/*.sql.gz | tail -n +15 | xargs -r rm --
echo "Backup written to $out"
