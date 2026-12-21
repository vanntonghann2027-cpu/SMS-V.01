#!/bin/zsh
# Push_GitHub.command
# Double-click on macOS to commit and push latest SMS code & data to GitHub (origin/main).

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$REPO_DIR"

echo "=========================================="
echo "  SMS Cambodia — Push to GitHub (main)"
echo "=========================================="
echo ""

# Stage all changes (excluding macOS .app bundle if present)
git add -A -- ':(exclude)SMS Cambodia.app'

if git diff --cached --quiet; then
  echo "[INFO] មិនមានការកែប្រែថ្មីសម្រាប់ Push ទៅ GitHub ទេ។"
  echo ""
  read -r "?ចុច Enter ដើម្បីបិទ..."
  exit 0
fi

echo "[INFO] បញ្ជីឯកសារដែលបានកែប្រែ៖"
git status -s
echo ""

DEFAULT_MSG="Auto-sync SMS code & data ($(date '+%Y-%m-%d %H:%M:%S'))"
read -r "USER_MSG?វាយចំណងជើង Commit (ឬចុច Enter ដើម្បីប្រើលំនាំដើម): "
MSG="${USER_MSG:-$DEFAULT_MSG}"

echo ""
echo "[INFO] កំពុង Commit..."
if ! git commit -m "$MSG"; then
  echo "[ERROR] Commit បរាជ័យ!"
  read -r "?ចុច Enter ដើម្បីបិទ..."
  exit 1
fi

echo ""
echo "[INFO] កំពុង Push ទៅ GitHub (origin/main)..."
if git push origin main; then
  echo ""
  echo "[OK] បាន Push ទៅ GitHub (origin/main) ដោយជោគជ័យ!"
else
  echo ""
  echo "[ERROR] Push ទៅ GitHub បរាជ័យ! សូមពិនិត្យអ៊ីនធឺណិត ឬសិទ្ធិ GitHub ។"
fi

echo ""
read -r "?ចុច Enter ដើម្បីបិទ..."
