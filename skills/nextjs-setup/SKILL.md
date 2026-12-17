---
name: nextjs-setup
description: Cria um projeto Next.js (App Router, TypeScript) limpo, sem código de exemplo, com a stack de qualidade já configurada - ESLint (flat config do eslint-config-next + eslint-config-prettier), Prettier, Husky, lint-staged, commitlint (conventional commits), Vitest (jsdom + Testing Library) e Playwright - e valida tudo no fim com o primeiro commit. Também configura a qualidade num projeto Next.js que já existe. Use quando o usuário pedir "novo projeto next", "criar app next do zero", "next com eslint, prettier, husky e vitest", "configurar qualidade no Next", "setup de testes no Next com Vitest e Playwright", ou rodar /nextjs-setup. Não instala libs de app (tRPC, Prisma, auth): isso é outra skill.
license: MIT
metadata:
  author: claudiosoaresdev
  version: "2.0.0"
---

# nextjs-setup

Deixa um projeto Next.js pronto para trabalhar com qualidade: lint, formatação, hooks de git, commits convencionais, testes unitários e end-to-end. Não cria páginas nem instala libs de app.

Há dois caminhos. Os dois usam os mesmos templates de `templates/` e nunca escrevem config à mão.

`<skill>` abaixo é a pasta desta skill (onde está este `SKILL.md`).

## Passo 1 — Escolher o caminho

- **Projeto novo:** pergunte a pasta de destino e, se quiser, o nome do projeto (padrão: nome da pasta). A pasta não pode existir com conteúdo: o script recusa. Vá para o passo 2.
- **Projeto que já existe:** vá para o passo 3.

## Passo 2 — Projeto novo (limpo)

```bash
bash "<skill>/scripts/init.sh" <pasta-destino> [nome-do-projeto]
```

O script:

1. roda `create-next-app` com TypeScript, ESLint, App Router, `src/`, alias `@/*` e sem Tailwind;
2. apaga os exemplos do `create-next-app` (páginas, CSS, SVGs, README) e copia o layout e a home mínimos de `templates/clean/`;
3. faz `git init`, instala as dependências de qualidade e grava as configs (`QS files --ci`);
4. baixa o Chromium do Playwright e formata o projeto com o Prettier;
5. roda `verify --e2e` (lint, formatação, tipos, testes, build, e2e e prova do commitlint);
6. faz o primeiro commit (`chore: initial project setup`), que já passa pelos hooks.

Não declare pronto se algum passo falhar: mostre o erro.

## Passo 3 — Projeto que já existe

Use o script `scripts/quality.mjs` (`QS` abaixo). Ele não cria o projeto e não apaga código.

```bash
QS() { node "<skill>/scripts/quality.mjs" "$@"; }
QS detect
```

Leia `pm`, `next`, `hasSrc`, `git`, `configs`, `jest` e `typesNodeMajor`.

- **Sem projeto Next** (`package.json` sem `next`, ou sem `package.json`): use o passo 2.
- **`git: false`**: rode `git init` e avise (o Husky precisa de `.git`).
- **`jest: true`**: o projeto já usa Jest. Não troque de runner sem pedido explícito; ofereça a migração como próximo passo e pare.
- **`typesNodeMajor` abaixo de 22**: o Vitest atual pede `@types/node@24` (o script sobe). Se o usuário precisar ficar no 20, use `--legacy-vitest` em todos os comandos abaixo (Vitest 4 com `vite-tsconfig-paths`).
- **Node abaixo de 20.9**: avise. Next 16 exige 20.9+.
- **Monorepo**: em Turborepo, prefira a skill `turborepo-quality-setup`.

Depois:

```bash
QS install            # --dry-run mostra os comandos sem instalar
QS files              # --ci para criar .github/workflows/ci.yml
npm run format        # uma vez, no projeto inteiro (avise: o diff fica grande; ideal é um commit só)
QS verify             # --e2e se os browsers estiverem instalados
```

- `install` usa o gerenciador do projeto (npm, pnpm, yarn ou bun).
- `files` grava as configs, acrescenta scripts sem trocar os que já existem e completa o `.gitignore`. Config existente com outro conteúdo faz o script parar sem gravar nada. Mostre a diferença e rode `QS files --force` só com o ok do usuário.
- Browsers do Playwright, com o ok do usuário (~100 MB): `npx playwright install --with-deps chromium` (no macOS, sem `--with-deps`).

**Falha em código que já existia:** não corrija em massa. Reporte a quantidade e ofereça `lint:fix` ou um plano.

## Bibliotecas instaladas

| Grupo | Pacotes |
| --- | --- |
| Lint e formatação | `eslint`, `eslint-config-next` (vêm do `create-next-app`), `prettier`, `eslint-config-prettier` |
| Hooks e commits | `husky`, `lint-staged`, `@commitlint/cli`, `@commitlint/config-conventional` |
| Testes unitários | `vitest`, `@vitest/coverage-v8`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `@types/node@24` |
| Testes e2e | `@playwright/test` |

## Decisões (explique em uma frase cada no resumo)

| Escolha | Motivo |
| --- | --- |
| Projeto novo com `create-next-app` e limpeza | Usa o gerador oficial e tira só o que é exemplo; não duplica versões do Next num template |
| Flat config do `eslint-config-next` | Padrão do `create-next-app`; Next 16 não tem mais `next lint` |
| `eslint-config-prettier`, sem `eslint-plugin-prettier` | O Prettier formata, o ESLint aponta problemas de código: mais rápido e sem conflito |
| `resolve.tsconfigPaths` no Vitest | O Vite resolve o alias `@/` do `tsconfig.json` sem plugin |
| `@types/node@24` | Exigido pelo Vitest atual, como no guia oficial do Next |
| Playwright contra `build` + `start` | Testa o que vai para produção |
| Husky 9 com `"prepare": "husky"` | Sintaxe atual (`husky install` é da versão antiga) |
| `npx --no --` no `commit-msg` | Não deixa o `npx` baixar pacote dentro do hook |

## Armadilhas

- **Corpo do commit:** o commitlint barra linhas com mais de 100 caracteres.
- **lint-staged:** nunca `eslint .` no config; ele passa só os arquivos staged.
- **`eslint-config-prettier/flat`** tem de ser o último item antes dos ignores.
- **Componentes async (Server Components)** não renderizam no Vitest: teste-os no Playwright.
- **Windows:** os hooks precisam do Git Bash.
- **Arquivos do shadcn** podem disparar `react-hooks/set-state-in-effect`: corrija com `useSyncExternalStore` ou, em código upstream, `// eslint-disable-next-line react-hooks/set-state-in-effect -- motivo`.

## Resumo final ao usuário

Pasta criada, scripts disponíveis, a saída do `verify`, o que ficou pendente (CI, primeiro commit se não foi feito) e as decisões acima. Próximo passo sugerido: a skill de stack de app, se o usuário quiser.
