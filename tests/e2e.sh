#!/usr/bin/env bash
# Ponta a ponta: create-next-app → install → files → format → verify (com e2e do Playwright).
# Precisa de rede. Uso: bash tests/e2e.sh [pasta-de-trabalho]
set -euo pipefail

here=$(cd "$(dirname "$0")/.." && pwd)
QS() { node "$here/skills/nextjs-quality-setup/scripts/quality.mjs" "$@"; }
work="${1:-$(mktemp -d)}"
mkdir -p "$work" && cd "$work"

npx --yes create-next-app@latest app --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-npm --yes >/dev/null
cd app
# no CI, sem identidade git, o create-next-app pode não criar o repositório
[ -d .git ] || { git init -q && git add -A && git -c user.name=ci -c user.email=ci@example.com commit -qm "Initial commit from Create Next App"; }
QS detect
QS install
npx playwright install --with-deps chromium >/dev/null 2>&1 || npx playwright install chromium
QS files --ci
npm run format >/dev/null
QS verify --e2e
# idempotência: rodar de novo não muda nada
before=$(git status --porcelain | sort | md5sum 2>/dev/null || git status --porcelain | sort | md5)
QS files --ci >/dev/null
after=$(git status --porcelain | sort | md5sum 2>/dev/null || git status --porcelain | sort | md5)
[ "$before" = "$after" ] || { echo "files não é idempotente" >&2; exit 1; }
echo "e2e ok"
