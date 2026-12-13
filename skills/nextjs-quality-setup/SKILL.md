---
name: nextjs-quality-setup
description: Cria (se preciso) e configura um projeto Next.js (App Router, TypeScript) com a stack de qualidade - ESLint (flat config do eslint-config-next + eslint-config-prettier), Prettier, Husky, lint-staged, commitlint (conventional commits), Vitest (jsdom + Testing Library) e Playwright - com scripts padronizados, um script que aplica as configs e outro que verifica tudo no fim. Use quando o usuário pedir "configurar qualidade no Next", "eslint, prettier e husky no Next.js", "setup de testes no Next com Vitest e Playwright", "criar projeto Next com qualidade", ou rodar /nextjs-quality-setup. Para a stack de app (tRPC, Better Auth, Prisma etc.), use a skill nextjs-trpc-setup depois desta.
license: MIT
metadata:
  author: claudiosoaresdev
  version: "1.1.0"
---

# nextjs-quality-setup

Deixa um projeto Next.js pronto para trabalhar com qualidade: lint, formatação, hooks de git, commits convencionais, testes unitários e end-to-end. Não cria páginas nem instala libs de app (isso é a skill `nextjs-trpc-setup`, que roda depois desta).

As configs ficam em `templates/` e quem grava é o `scripts/quality.mjs`. Não escreva as configs à mão: o script usa o gerenciador do projeto, respeita o que já existe e é testado no CI.

`<skill>` abaixo é a pasta desta skill (onde está este `SKILL.md`).

```bash
QS() { node "<skill>/scripts/quality.mjs" "$@"; }
```

## Passo 1 — Detectar

```bash
QS detect
```

Leia `pm`, `next`, `hasSrc`, `git`, `configs`, `jest` e `typesNodeMajor`.

- **Sem projeto Next** (`package.json` sem `next`, ou sem `package.json`): pergunte o nome da pasta e crie:

  ```bash
  npx create-next-app@latest <nome> --ts --eslint --tailwind --app --src-dir --import-alias "@/*" --use-npm --yes
  ```

  Troque `--use-npm` por `--use-pnpm`, `--use-yarn` ou `--use-bun` se o usuário preferir. Depois, `cd <nome>` e rode `QS detect` de novo.
- **`git: false`**: rode `git init` e avise (o Husky precisa de `.git`).
- **`jest: true`**: o projeto já usa Jest. Não troque de runner sem pedido explícito; ofereça a migração como próximo passo e pare.
- **`typesNodeMajor` abaixo de 22**: o Vitest atual pede `@types/node@24` (o script sobe). Se o usuário precisar ficar no 20, use `--legacy-vitest` em todos os comandos abaixo (Vitest 4 com `vite-tsconfig-paths`).
- **Node abaixo de 20.9**: avise. Next 16 exige 20.9+, e o Vitest atual pede 22+ na prática.
- **Monorepo**: em Turborepo, prefira a skill `turborepo-quality-setup`.

## Passo 2 — Confirmar escopo (só pergunte se mudar o resultado)

- Tudo (padrão) ou sem Playwright (`--no-e2e`).
- CI no GitHub Actions (`--ci` no passo 4).
- Baixar os browsers do Playwright agora (download de ~100 MB).

## Passo 3 — Instalar dependências

```bash
QS install            # --dry-run mostra os comandos sem instalar
```

| Grupo | Pacotes |
| --- | --- |
| Lint e formatação | `prettier`, `eslint-config-prettier` (e `eslint`/`eslint-config-next` se faltarem) |
| Hooks e commits | `husky`, `lint-staged`, `@commitlint/cli`, `@commitlint/config-conventional` |
| Testes unitários | `vitest`, `@vitest/coverage-v8`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `@types/node@24` |
| Testes e2e | `@playwright/test` |

Browsers, com o ok do usuário: `npx playwright install --with-deps chromium` (no macOS, sem `--with-deps`).

## Passo 4 — Gravar as configs

```bash
QS files              # --ci para criar .github/workflows/ci.yml
```

O script grava `.prettierrc.json`, `.prettierignore`, `lint-staged.config.mjs`, `commitlint.config.mjs`, `vitest.config.mts`, `vitest.setup.ts`, `playwright.config.ts`, `e2e/home.spec.ts`, `.husky/pre-commit` e `.husky/commit-msg` (executáveis), um teste de `cn` se existir `src/lib/utils.ts`, e:

- **ESLint:** no `eslint.config.mjs` do `create-next-app`, só acrescenta `eslint-config-prettier/flat` por último e os ignores de teste. Formato desconhecido ou `.eslintrc*` antigo: para e pede ajuste manual.
- **Scripts:** acrescenta `lint`, `lint:fix`, `format`, `format:check`, `typecheck`, `test`, `test:watch`, `test:coverage`, `test:e2e` e `prepare`. Script que já existe com outro valor **fica como está** e é listado.
- **`.gitignore`:** acrescenta as pastas de cobertura e relatórios.
- **Husky:** ativa os hooks (`core.hooksPath = .husky/_`).

**Saída 2:** já existe uma config com conteúdo diferente. Nada foi gravado. Mostre a diferença ao usuário (o modelo está em `templates/`) e rode `QS files --force` só com o ok dele.

## Passo 5 — Formatar e verificar

```bash
npm run format        # uma vez, no projeto inteiro (use o gerenciador do projeto)
QS verify             # --e2e se os browsers estiverem instalados
```

Em projeto com histórico, avise antes do `format`: o diff fica grande e o ideal é um commit só para ele (`style: format with prettier`).

O `verify` roda `lint`, `format:check`, `typecheck`, `test`, `build` (e `test:e2e` com `--e2e`), confere se o Husky está ativo e se o commitlint **rejeita** `Mensagem errada.` (sem criar commit). Não declare pronto com algum `FAIL`.

Falha em código que já existia: **não corrija em massa**. Reporte a quantidade e ofereça `lint:fix` ou um plano.

Não commite sem o usuário pedir. Sugestão de mensagem: `chore: setup quality tools`.

## Decisões (explique em uma frase cada no resumo)

| Escolha | Motivo |
| --- | --- |
| Flat config do `eslint-config-next` | Padrão do `create-next-app`; Next 16 não tem mais `next lint` |
| `eslint-config-prettier`, sem `eslint-plugin-prettier` | O Prettier formata, o ESLint aponta problemas de código: lint mais rápido e sem conflito |
| `resolve.tsconfigPaths` no Vitest | O Vite resolve o alias `@/` do `tsconfig.json` sem plugin |
| `@types/node@24` | Exigido pelo Vitest atual, como no guia oficial do Next |
| Playwright contra `build` + `start` | Testa o que vai para produção |
| Husky 9 com `"prepare": "husky"` | Sintaxe atual (`husky install` é da versão antiga) |
| `npx --no --` no `commit-msg` | Não deixa o `npx` baixar pacote dentro do hook |

## Armadilhas

- **lint-staged:** nunca `eslint .` no config; ele passa só os arquivos staged.
- **`eslint-config-prettier/flat`** tem de ser o último item antes dos ignores.
- **Componentes async (Server Components)** não renderizam no Vitest: teste-os no Playwright.
- **Windows:** os hooks precisam do Git Bash.
- **Arquivos do shadcn** podem disparar `react-hooks/set-state-in-effect`: corrija com `useSyncExternalStore` ou, em código upstream, `// eslint-disable-next-line react-hooks/set-state-in-effect -- motivo`.

## Resumo final ao usuário

Arquivos criados ou alterados, scripts novos (e os mantidos), a saída do `QS verify`, o que ficou pendente (browsers do Playwright, CI, primeiro commit) e as decisões acima. Próximo passo sugerido: `nextjs-trpc-setup`.
