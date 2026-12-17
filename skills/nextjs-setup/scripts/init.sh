#!/usr/bin/env bash
# Uso: init.sh <pasta-destino> [nome-do-projeto]
# Cria um projeto Next.js limpo (sem exemplos do create-next-app) com a stack de qualidade.
set -euo pipefail
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="${1:?uso: init.sh <pasta-destino> [nome-do-projeto]}"
NAME="${2:-$(basename "$TARGET")}"
QS() { node "$SKILL/scripts/quality.mjs" "$@"; }

if [ -e "$TARGET" ] && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ]; then
  echo "erro: $TARGET já existe e não está vazia" >&2; exit 1
fi
mkdir -p "$TARGET"
TARGET="$(cd "$TARGET" && pwd)"
PARENT="$(dirname "$TARGET")"
BASE="$(basename "$TARGET")"

# 1. base do create-next-app, sem Tailwind e sem git (o git é criado abaixo)
rmdir "$TARGET"
(cd "$PARENT" && npx --yes create-next-app@latest "$BASE" \
  --ts --eslint --app --src-dir --import-alias "@/*" --use-npm \
  --no-tailwind --disable-git --yes >/dev/null)
cd "$TARGET"

# 2. limpeza: sem páginas, CSS, imagens e README de exemplo
rm -rf public/*.svg src/app/page.module.css
cp -R "$SKILL/templates/clean/." .
grep -rl '__PROJECT_NAME__' . --exclude-dir=node_modules | xargs sed -i.bak "s/__PROJECT_NAME__/$NAME/g"
find . -name '*.bak' -not -path './node_modules/*' -delete

# 3. git antes das configs (o Husky precisa de .git)
git init -q -b main

# 4. bibliotecas de qualidade e configs
QS install
QS files --ci
npx playwright install --with-deps chromium >/dev/null 2>&1 || npx playwright install chromium
npm run format >/dev/null

# 5. verificação: lint, tipos, testes, build, e2e e hooks
QS verify --e2e

git add -A
git commit -q -m "chore: initial project setup"
echo "ok: $NAME pronto em $TARGET"
