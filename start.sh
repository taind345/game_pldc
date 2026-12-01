#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${1:-8765}"
URL="http://127.0.0.1:${PORT}"

echo "Đang khởi động game Hành Trình Công Lý tại ${URL} ..."
if command -v xdg-open >/dev/null 2>&1; then
  (sleep 1 && xdg-open "${URL}" >/dev/null 2>&1 || true) &
fi

exec python3 "${SCRIPT_DIR}/server.py" --port "${PORT}"
