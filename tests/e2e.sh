#!/usr/bin/env bash
# Ponta a ponta com o Next.js real.
#  A) projeto novo: init.sh → commit inicial, commitlint, recusa de pasta não vazia
#  B) projeto existente: create-next-app → install → files → format → verify --e2e
# Precisa de rede. Uso: bash tests/e2e.sh [pasta-de-trabalho]
set -euo pipefail

here=$(cd "$(dirname "$0")/.." && pwd)
skill="$here/skills/nextjs-setup"
QS() { node "$skill/scripts/quality.mjs" "$@"; }
work="${1:-$(mktemp -d)}"
mkdir -p "$work"

# --- A) projeto novo
bash "$skill/scripts/init.sh" "$work/novo" novo
cd "$work/novo"
git log --oneline | grep -q "chore: initial project setup"
npm run format:check
npm test
echo "mensagem fora do padrão" | npx --no -- commitlint >/dev/null 2>&1 && { echo "commitlint deveria rejeitar" >&2; exit 1; }
bash "$skill/scripts/init.sh" "$work/novo" novo >/dev/null 2>&1 && { echo "init.sh deveria recusar pasta não vazia" >&2; exit 1; }
echo "A ok"

# --- B) projeto existente
cd "$work"
npx --yes create-next-app@latest existente --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-npm --yes >/dev/null
cd existente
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
echo "B ok"

echo "e2e ok"
