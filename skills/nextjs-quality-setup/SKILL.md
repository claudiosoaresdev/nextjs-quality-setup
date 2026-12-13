---
name: nextjs-quality-setup
description: Cria (se preciso) e configura um projeto Next.js (App Router, TypeScript) com a stack de qualidade - ESLint (flat config do eslint-config-next + eslint-config-prettier), Prettier, Husky, lint-staged, commitlint (conventional commits), Vitest (jsdom + Testing Library) e Playwright - com scripts padronizados e validação no fim. Use quando o usuário pedir "configurar qualidade no Next", "eslint, prettier e husky no Next.js", "setup de testes no Next com Vitest e Playwright", "criar projeto Next com qualidade", ou rodar /nextjs-quality-setup. Para a stack de app (tRPC, Better Auth, Prisma etc.), use a skill nextjs-trpc-setup depois desta.
license: MIT
metadata:
  author: claudiosoaresdev
  version: "1.0.1"
---

# nextjs-quality-setup

Deixa um projeto Next.js pronto para trabalhar com qualidade: lint, formatação, hooks de git, commits convencionais, testes unitários e testes end-to-end. Não cria páginas de produto nem instala libs de app.

A skill irmã `nextjs-trpc-setup` instala a stack de app (TanStack, tRPC, Better Auth, Prisma, next-intl, nuqs etc.) e assume que esta já rodou.

## Princípios

- **Nunca sobrescreva sem perguntar.** Se já existir `eslint.config.*`, `.prettierrc*`, `prettier.config.*`, `commitlint.config.*`, `lint-staged.config.*`, `vitest.config.*`, `playwright.config.*` ou `.husky/`, leia, explique a diferença e proponha a mudança antes de editar.
- **Detecte antes de escrever** (Passo 1).
- **Use o gerenciador do projeto.** O lockfile decide: `pnpm-lock.yaml` → pnpm, `yarn.lock` → yarn, `bun.lock`/`bun.lockb` → bun, senão npm. Nunca misture. Os exemplos usam npm: troque `npm i -D` por `pnpm add -D`, `yarn add -D` ou `bun add -d`, e `npx` por `pnpm exec`, `yarn` ou `bunx`.
- **Versões atuais.** Na dúvida sobre uma API, consulte a documentação (Context7) ou `node_modules/next/dist/docs/` antes de escrever. Next 16 removeu o `next lint`: o lint roda com `eslint` direto.
- **Não troque o que funciona.** Se o projeto usa Jest, Biome ou outro runner, não substitua sem pedido explícito. Ofereça a migração como próximo passo.
- **Não corrija em massa código que já existia.** Se o lint ou os testes falharem em código antigo, reporte e ofereça `lint:fix` ou um plano.

## Passo 1 — Detectar o projeto

Na raiz:

```bash
node -v
ls -la
cat package.json 2>/dev/null
ls pnpm-lock.yaml yarn.lock bun.lock bun.lockb package-lock.json 2>/dev/null
git rev-parse --is-inside-work-tree 2>/dev/null || echo "NO_GIT"
ls eslint.config.* .eslintrc* .prettierrc* prettier.config.* commitlint.config.* lint-staged.config.* vitest.config.* playwright.config.* .husky 2>/dev/null
grep -E '"(next|react|typescript|@types/node|vitest|jest)"' package.json 2>/dev/null
```

Registre: gerenciador, versão do Next e do Node, se usa `src/`, TypeScript, git, `@types/node` e configs existentes.

## Passo 2 — Sem projeto Next? Crie

Se não houver `package.json` com `next`, pergunte o nome da pasta e crie com as opções padrão desta skill (TypeScript, App Router, Tailwind, ESLint, `src/`, alias `@/*`):

```bash
npx create-next-app@latest <nome> --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-npm --yes
cd <nome>
```

Troque `--use-npm` por `--use-pnpm`, `--use-yarn` ou `--use-bun` se o usuário preferir. O `create-next-app` já faz `git init` e o primeiro commit.

## Passo 3 — Confirmar escopo (só pergunte se mudar o resultado)

- Instalar tudo (padrão) ou só parte (ex.: sem Playwright).
- Baixar os browsers do Playwright agora (download grande: pergunte).
- Monorepo? Lint, format e hooks vão na raiz; Vitest e Playwright em cada app. Em Turborepo, prefira a skill `turborepo-quality-setup`.

## Passo 4 — Pré-requisitos

- Sem `.git`: rode `git init` antes do Husky e avise o usuário.
- Node abaixo de 20.9: avise. Next 16 exige 20.9+, e o Vitest atual pede Node 22+ na prática.
- Windows: os hooks `.husky/*` precisam do Git Bash.

## Passo 5 — Instalar dependências

```bash
# Lint e formatação
npm i -D prettier eslint-config-prettier
# Hooks e commits
npm i -D husky lint-staged @commitlint/cli @commitlint/config-conventional
# Testes unitários
npm i -D vitest @vitest/coverage-v8 @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom @types/node@24
# Testes end-to-end
npm i -D @playwright/test
```

Regras de versão:

- `eslint` e `eslint-config-next` já vêm do `create-next-app`. Se faltarem, instale `eslint eslint-config-next` na mesma versão do `next`.
- **Vitest:** o guia oficial do Next usa o Vitest atual com `@types/node@24`. Se o projeto precisar ficar com `@types/node@20`, fixe `vitest@^4` e `@vitest/coverage-v8@^4`, não instale `@types/node@24` e instale também `vite-tsconfig-paths` (o Vite que vem com o Vitest 4 não resolve o alias `@/` sozinho; ver a nota do `vitest.config.mts`). `@vitest/coverage-v8` sempre na mesma major do `vitest`.
- `@commitlint/cli` e `@commitlint/config-conventional` na mesma major.
- Não instale `eslint-plugin-prettier`. O padrão é `eslint-config-prettier` (desliga regras que brigam com o Prettier) e o Prettier rodando à parte.

## Passo 6 — Criar os arquivos

### `eslint.config.mjs`

Se já existe a config do `create-next-app`, mantenha e só acrescente o `eslint-config-prettier/flat` por **último** e os ignores que faltarem. Config completa, para criar do zero:

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
```

### `.prettierrc.json`

```json
{
  "semi": true,
  "singleQuote": false,
  "trailingComma": "all",
  "printWidth": 80
}
```

Se o projeto usa Tailwind e o usuário quiser ordenar classes, ofereça `prettier-plugin-tailwindcss` (opcional, não instale sem perguntar).

### `.prettierignore`

```
node_modules
.next
out
build
dist
coverage
playwright-report
test-results
next-env.d.ts
package-lock.json
pnpm-lock.yaml
yarn.lock
bun.lock
*.tsbuildinfo
src/generated
```

### `lint-staged.config.mjs`

```js
/** @type {import('lint-staged').Configuration} */
const config = {
  "*.{js,jsx,ts,tsx,mjs,mts,cjs,cts}": ["eslint --fix", "prettier --write"],
  "*.{json,md,mdx,css,yml,yaml}": ["prettier --write"],
};

export default config;
```

Não ponha `eslint .` aqui: o lint-staged passa só os arquivos staged como argumento.

### `commitlint.config.mjs`

```js
/** @type {import('@commitlint/types').UserConfig} */
const config = {
  extends: ["@commitlint/config-conventional"],
};

export default config;
```

### Husky 9

```bash
npx husky init
```

O `init` cria `.husky/pre-commit` e põe `"prepare": "husky"` no `package.json`. Troque o conteúdo dos hooks:

`.husky/pre-commit`:

```
npx lint-staged
```

`.husky/commit-msg`:

```
npx --no -- commitlint --edit "$1"
```

```bash
chmod +x .husky/pre-commit .husky/commit-msg
```

Não use `husky install` (sintaxe antiga). Mantenha `npx --no --` no `commit-msg`, senão o `npx` pode tentar baixar pacote.

### `vitest.config.mts`

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules", ".next", "coverage", "e2e/**"],
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      include: ["src/**"],
      reporter: ["text", "html"],
    },
  },
});
```

`resolve.tsconfigPaths` faz o Vite ler os `paths` do `tsconfig.json`, então o alias `@/` funciona nos testes sem plugin. No Vitest 4 (fallback acima), troque essa linha por `plugins: [tsconfigPaths(), react()]` com `import tsconfigPaths from "vite-tsconfig-paths"`.

Sem `src/`, troque os globs `src/**` por `app/**`, `components/**` e `lib/**`.

### `vitest.setup.ts`

```ts
import "@testing-library/jest-dom/vitest";
```

### Teste de exemplo `src/lib/utils.test.ts` (só se não houver nenhum teste)

Se existir `src/lib/utils.ts` com `cn` (shadcn), teste-o. Senão, crie um teste mínimo de uma função pura do projeto. O objetivo é provar que o Vitest, o alias `@/` e o jsdom funcionam:

```ts
import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("cn", () => {
  it("junta classes e resolve conflitos do Tailwind", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });
});
```

Componentes **async** (Server Components) não renderizam no Vitest: teste-os no Playwright.

### `playwright.config.ts`

```ts
import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT) || 3000;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run build && npm run start -- -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
```

### `e2e/home.spec.ts`

```ts
import { expect, test } from "@playwright/test";

test("a home abre", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.ok()).toBe(true);
});
```

Browsers: `npx playwright install --with-deps chromium` (pergunte antes, é grande).

### `.gitignore` (acrescente o que faltar)

```
# testes
/coverage
/playwright-report
/test-results
/blob-report
/playwright/.cache
```

### Scripts do `package.json`

Acrescente sem apagar as chaves existentes nem mudar a ordem delas:

```json
{
  "lint": "eslint",
  "lint:fix": "eslint --fix",
  "format": "prettier --write .",
  "format:check": "prettier --check .",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:coverage": "vitest run --coverage",
  "test:e2e": "playwright test",
  "prepare": "husky"
}
```

## Passo 7 — Formatar o que já existe

```bash
npm run format
```

Isso reformata o projeto inteiro uma vez. Em projeto com histórico, avise antes: o diff fica grande e o ideal é um commit só para isso (`style: format with prettier`).

## Passo 8 — Validar (não declare pronto sem rodar)

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

Com os browsers instalados, rode também `npm run test:e2e`.

Prove os hooks:

```bash
git add -A
git commit -m "Mensagem errada."          # deve ser rejeitado pelo commitlint
git commit -m "chore: setup quality tools"  # deve passar (só com o ok do usuário)
```

Não commite sem o usuário pedir. Se ele não quiser commitar agora, mostre o comando para testar depois.

## Passo 9 — CI (opcional, pergunte)

Se o usuário quiser, crie `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run format:check
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

## Armadilhas conhecidas

- **Husky 9:** `"prepare": "husky"`, não `husky install`.
- **lint-staged:** nunca `eslint .` no config.
- **`commit-msg`:** mantenha `npx --no --`.
- **`eslint-config-prettier/flat`** tem de ser o último item antes dos ignores, senão regras de estilo voltam a brigar com o Prettier.
- **Vitest sem `resolve.tsconfigPaths`** (ou sem `vite-tsconfig-paths` no Vitest 4) não resolve `@/`: os testes falham com "Failed to resolve import". Com o Vitest atual, não instale `vite-tsconfig-paths`: o Vite avisa que o plugin é redundante.
- **`create-next-app` recente já vem com ESLint 10.** A flat config acima funciona igual; não rebaixe.
- **Vitest 5 e `@types/node@20`** não convivem. Suba para `@types/node@24` ou fixe o Vitest 4.
- **Vitest e Playwright** varrem `node_modules`, `.next` e `e2e/` se `include`/`testDir` não forem restritos (já restritos acima).
- **Playwright na porta errada:** o `webServer` e o `baseURL` usam a mesma `PORT`.
- **Arquivos do shadcn** podem disparar `react-hooks/set-state-in-effect`. Corrija com `useSyncExternalStore` ou, em código upstream, `// eslint-disable-next-line react-hooks/set-state-in-effect -- motivo`.

## Resumo final ao usuário

Liste os arquivos criados ou alterados, os scripts novos, o resultado de cada comando de validação e o que ficou pendente (browsers do Playwright, CI, primeiro commit). Explique as escolhas em uma frase cada: flat config do Next (padrão do `create-next-app`), `eslint-config-prettier` em vez de `eslint-plugin-prettier` (lint mais rápido e sem conflito), Vitest com `resolve.tsconfigPaths` (alias `@/` sem plugin), Playwright contra o build de produção (o que vai para o ar).

Próximo passo sugerido: `nextjs-trpc-setup` para instalar a stack de app.
