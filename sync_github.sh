#!/bin/zsh
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$REPO_DIR"

# Stage code changes and latest live data/SQLite DB
git add -A

if git diff --cached --quiet; then
  echo "No new changes to commit."
  exit 0
fi

MSG="${1:-Auto-sync SMS code & latest SQLite/JSON data ($(date '+%Y-%m-%d %H:%M:%S'))}"
git commit -m "$MSG"
git push origin main
echo "Synced to GitHub (origin/main) successfully."
