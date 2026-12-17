# Next.js Setup

[![Release](https://img.shields.io/github/v/release/claudiosoaresdev/nextjs-setup)](https://github.com/claudiosoaresdev/nextjs-setup/releases)
[![Validate](https://github.com/claudiosoaresdev/nextjs-setup/actions/workflows/validate.yml/badge.svg)](https://github.com/claudiosoaresdev/nextjs-setup/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Skill para agentes de IA que cria um projeto [Next.js](https://nextjs.org) limpo, sem código de exemplo, com a stack de qualidade focada no frontend: lint, formatação, hooks de git, commits convencionais, testes unitários e testes end-to-end. Também configura a qualidade num projeto que já existe.

## Para que serve

Todo projeto novo começa com as mesmas horas de configuração: ESLint brigando com o Prettier, hook de git que não roda, Vitest que não resolve o alias `@/`, Playwright apontando para a porta errada. Esta skill cria o projeto a partir de um `create-next-app` limpo e prova que tudo funciona antes do primeiro commit.

## O que instala

| Ferramenta | Libs | Para quê |
| --- | --- | --- |
| ESLint | `eslint`, `eslint-config-next` (já vêm do `create-next-app`), `eslint-config-prettier` | Flat config oficial do Next (Core Web Vitals + TypeScript), sem regras de estilo que brigam com o Prettier |
| Prettier | `prettier` | Formatação única no projeto todo |
| Husky | `husky` 9 | Hooks de git `pre-commit` e `commit-msg` |
| lint-staged | `lint-staged` | ESLint e Prettier só nos arquivos do commit |
| commitlint | `@commitlint/cli`, `@commitlint/config-conventional` | Mensagens no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/) |
| Vitest | `vitest`, `@vitest/coverage-v8`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `@types/node@24` | Testes unitários e de componentes, com cobertura |
| Playwright | `@playwright/test` | Testes end-to-end contra o build de produção |

### Scripts no `package.json`

| Script | Comando |
| --- | --- |
| `lint` / `lint:fix` | `eslint` / `eslint --fix` |
| `format` / `format:check` | `prettier --write .` / `prettier --check .` |
| `typecheck` | `next typegen && tsc --noEmit` (gera os tipos de rota antes, sem precisar de build) |
| `test` / `test:watch` / `test:coverage` | `vitest run` / `vitest` / `vitest run --coverage` |
| `test:e2e` | `playwright test` |
| `prepare` | `husky` |

## Como funciona

### Projeto novo

```bash
bash skills/nextjs-setup/scripts/init.sh ../minha-app [minha-app]
```

1. Roda `create-next-app` (TypeScript, ESLint, App Router, `src/`, alias `@/*`, sem Tailwind).
2. Apaga os exemplos (páginas, CSS, SVGs, README) e copia o layout e a home mínimos de `templates/clean/`.
3. `git init`, instala as dependências de qualidade e grava as configs.
4. Baixa o Chromium do Playwright e formata o projeto.
5. Roda `verify --e2e`.
6. Faz o primeiro commit, que já passa pelos hooks e pelo commitlint.

O script recusa uma pasta de destino que já tenha conteúdo.

### Projeto que já existe

`scripts/quality.mjs` faz `detect`, `install`, `files`, `verify`. Ele grava as configs sem sobrescrever o que você já tem: config existente com conteúdo diferente faz o script parar até você aprovar o `--force`. Rodar de novo não muda nada.

## Instalação

Clone o repositório e linke a skill:

```bash
git clone https://github.com/claudiosoaresdev/nextjs-setup.git
ln -s "$PWD/nextjs-setup/skills/nextjs-setup" ~/.claude/skills/nextjs-setup
```

Requisitos: Node.js 20.9+ (22+ recomendado), git, e npm, pnpm, yarn ou bun.

## Quando usar

- "Cria um app Next.js do zero com ESLint, Prettier e Husky."
- "Configura a qualidade neste projeto Next."
- "Coloca Vitest e Playwright no Next."

Ou chame direto: `/nextjs-setup`.

## Atualizar os templates

Edite os arquivos em `skills/nextjs-setup/templates/` (o layout e a home de projeto novo ficam em `templates/clean/`; mantenha `__PROJECT_NAME__` onde ele é substituído), registre no `CHANGELOG.md` e rode `node .github/scripts/validate.mjs`.

## Testes

- **Validação** (`.github/scripts/validate.mjs`): frontmatter, versão no CHANGELOG, caminhos citados e sintaxe dos scripts. Roda no CI.
- **Unitários** (`tests/quality.test.mjs`): `files` em projetos de exemplo, fusão com o `eslint.config.mjs` do `create-next-app`, conflitos e `--force`, idempotência.
- **Ponta a ponta** (`tests/e2e.sh`): projeto novo com `init.sh` e projeto existente com `quality.mjs`, ambos com `verify --e2e`. Roda no CI a cada push.

## Skills relacionadas

- [`turborepo-quality-setup`](https://github.com/claudiosoaresdev/turborepo-quality-setup): para monorepos Turborepo.
- [`nestjs-setup`](https://github.com/claudiosoaresdev/nestjs-setup): o equivalente para APIs NestJS.

## Contribuindo

Veja [CONTRIBUTING.md](CONTRIBUTING.md). Mudanças ficam registradas no [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE)
