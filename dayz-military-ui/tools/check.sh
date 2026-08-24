#!/usr/bin/env bash
# Полная проверка перед коммитом и упаковкой PBO.
set -euo pipefail
cd "$(dirname "$0")/.."

python3 tools/generate_layouts.py --check
python3 tools/validate_layout.py gui/layouts/*.layout
python3 tools/audit_dayz_sources.py scripts
