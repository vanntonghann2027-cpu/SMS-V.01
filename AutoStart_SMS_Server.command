#!/bin/zsh
# AutoStart_SMS_Server.command
# Double-click on macOS to start the SMS Server on http://localhost:8080 and open the browser.
# You can also add this file to System Settings -> General -> Login Items for auto-start on login.

set -e

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$APP_DIR"

PORT=8080
URL="http://localhost:${PORT}"
LOG_FILE="${APP_DIR}/data/server.log"
mkdir -p "${APP_DIR}/data"

echo "=========================================="
echo "  SMS Cambodia — AutoStart Server (macOS)"
echo "=========================================="

# Find python3
PYTHON_BIN="$(command -v python3 || echo /usr/bin/python3)"
if [ ! -x "$PYTHON_BIN" ]; then
  echo "[ERROR] រកមិនឃើញ python3 ទេ។ សូមដំឡើង Python 3 ជាមុនសិន!"
  read -r "?ចុច Enter ដើម្បីបិទ..."
  exit 1
fi

# Check if port 8080 is already listening
is_running() {
  curl -s -o /dev/null --max-time 1 "$URL" 2>/dev/null
}

if is_running; then
  echo "[OK] SMS Server កំពុងដំណើរការស្រាប់ហើយនៅ ${URL}"
  open "$URL"
  sleep 1
  exit 0
fi

# Stop any stale server.py processes bound to this folder
pkill -f "${APP_DIR}/server.py" 2>/dev/null || true
sleep 0.5

# Start server.py in background (detached so closing Terminal keeps server running)
echo "[INFO] កំពុងចាប់ផ្ដើម SMS Server..."
nohup "$PYTHON_BIN" "${APP_DIR}/server.py" >> "$LOG_FILE" 2>&1 &
SERVER_PID=$!
disown "$SERVER_PID" 2>/dev/null || true

# Wait up to 10 seconds for server to become ready
READY=0
for i in {1..20}; do
  if is_running; then
    READY=1
    break
  fi
  sleep 0.5
done

if [ "$READY" -eq 1 ]; then
  echo "[OK] SMS Server បានចាប់ផ្ដើមដោយជោគជ័យ! (PID: ${SERVER_PID})"
  echo "[INFO] URL : ${URL}"
  echo "[INFO] Log : ${LOG_FILE}"
  open "$URL"
  sleep 1
else
  echo "[ERROR] មិនអាចចាប់ផ្ដើម SMS Server បានទេ។ សូមពិនិត្យ Log ខាងក្រោម៖"
  tail -n 20 "$LOG_FILE" 2>/dev/null || true
  read -r "?ចុច Enter ដើម្បីបិទ..."
  exit 1
fi
