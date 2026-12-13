# Next.js Quality Setup

[![Release](https://img.shields.io/github/v/release/claudiosoaresdev/nextjs-quality-setup)](https://github.com/claudiosoaresdev/nextjs-quality-setup/releases)
[![Validate](https://github.com/claudiosoaresdev/nextjs-quality-setup/actions/workflows/validate.yml/badge.svg)](https://github.com/claudiosoaresdev/nextjs-quality-setup/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Skill para agentes de IA que cria (se preciso) e configura um projeto [Next.js](https://nextjs.org) com a stack de qualidade completa: lint, formatação, hooks de git, commits convencionais, testes unitários e testes end-to-end.

> Primeira parte do setup de um projeto Next.js. A segunda é a skill [`nextjs-trpc-setup`](https://github.com/claudiosoaresdev/nextjs-trpc-setup), que instala a stack de app.

## Para que serve

Todo projeto novo começa com as mesmas horas de configuração: ESLint brigando com o Prettier, hook de git que não roda, Vitest que não resolve o alias `@/`, Playwright apontando para a porta errada. Esta skill aplica uma configuração já validada e testa tudo no fim, sem sobrescrever o que você já tem.

## O que instala

| Ferramenta | Libs | Para quê |
| --- | --- | --- |
| ESLint | `eslint`, `eslint-config-next` (já vêm do `create-next-app`), `eslint-config-prettier` | Lint com a flat config oficial do Next (Core Web Vitals + TypeScript), sem regras de estilo que brigam com o Prettier |
| Prettier | `prettier` | Formatação única no projeto todo |
| Husky | `husky` 9 | Hooks de git `pre-commit` e `commit-msg` |
| lint-staged | `lint-staged` | ESLint e Prettier só nos arquivos do commit |
| commitlint | `@commitlint/cli`, `@commitlint/config-conventional` | Mensagens no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/) |
| Vitest | `vitest`, `@vitest/coverage-v8`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `@testing-library/jest-dom`, `@types/node@24` | Testes unitários e de componentes, com cobertura |
| Playwright | `@playwright/test` | Testes end-to-end contra o build de produção |

### Arquivos criados

`eslint.config.mjs` (ou só o `eslint-config-prettier` acrescentado ao do `create-next-app`), `.prettierrc.json`, `.prettierignore`, `lint-staged.config.mjs`, `commitlint.config.mjs`, `.husky/pre-commit`, `.husky/commit-msg`, `vitest.config.mts`, `vitest.setup.ts`, `playwright.config.ts`, um teste e2e de exemplo, um teste do `cn` se o projeto tiver shadcn, e, se você quiser, `.github/workflows/ci.yml`.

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

As configs ficam em `templates/` e quem aplica é o script `scripts/quality.mjs`, testado no CI. O agente não escreve config à mão.

1. **`detect`:** gerenciador de pacotes, versões do Next e do Node, `src/`, git, Jest, `@types/node` e configs existentes.
2. **Projeto novo**, se não houver: `create-next-app` com TypeScript, App Router, Tailwind, ESLint, `src/` e alias `@/*`.
3. **`install`:** as dependências com o gerenciador do projeto (npm, pnpm, yarn ou bun).
4. **`files`:** grava as configs, acrescenta os scripts sem trocar os que existem, ativa o Husky e completa o `.gitignore`. Config existente com outro conteúdo faz o script parar sem gravar nada, até você aprovar o `--force`. Rodar de novo não muda nada.
5. **Formata** o projeto uma vez com o Prettier.
6. **`verify`:** `lint`, `format:check`, `typecheck`, `test`, `build`, `test:e2e` (com `--e2e`), Husky ativo e commitlint rejeitando mensagem fora do padrão.

## Quando usar

- "Configura a qualidade neste projeto Next."
- "Cria um projeto Next com ESLint, Prettier e Husky."
- "Coloca Vitest e Playwright no Next."

Ou chame direto: `/nextjs-quality-setup`.

## Requisitos

- Node.js 20.9+ (22+ recomendado para o Vitest atual).
- git.
- npm, pnpm, yarn ou bun.

## Instalação

A skill fica em [`skills/nextjs-quality-setup/`](skills/nextjs-quality-setup). Escolha o jeito que combina com o seu agente.

### Claude Code: como plugin (recomendado)

Dentro do Claude Code:

```text
/plugin marketplace add claudiosoaresdev/nextjs-quality-setup
/plugin install nextjs-quality-setup@nextjs-quality-setup
```

Para atualizar depois: `/plugin marketplace update nextjs-quality-setup`.

### Qualquer agente: com o CLI `skills`

O [CLI `skills`](https://github.com/vercel-labs/skills) copia a skill para a pasta certa de cada agente:

```bash
npx skills add claudiosoaresdev/nextjs-quality-setup                    # pergunta em quais agentes instalar
npx skills add claudiosoaresdev/nextjs-quality-setup -g -a claude-code  # global, só no Claude Code
npx skills add claudiosoaresdev/nextjs-quality-setup -g -a codex        # global, só no Codex
npx skills add claudiosoaresdev/nextjs-quality-setup -g -a antigravity  # global, só no Antigravity
```

### Manual (clone e copie a pasta)

```bash
git clone https://github.com/claudiosoaresdev/nextjs-quality-setup.git
```

Depois copie (ou crie um link simbólico de) `skills/nextjs-quality-setup` para a pasta de skills do agente:

| Agente | Global (todos os projetos) | Só no projeto |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/nextjs-quality-setup/` | `.claude/skills/nextjs-quality-setup/` |
| Codex | `~/.codex/skills/nextjs-quality-setup/` | `.agents/skills/nextjs-quality-setup/` |
| Antigravity | `~/.gemini/config/skills/nextjs-quality-setup/` | `.agents/skills/nextjs-quality-setup/` |

Exemplo para o Claude Code, com link simbólico (um `git pull` no clone atualiza a skill):

```bash
ln -s "$(pwd)/nextjs-quality-setup/skills/nextjs-quality-setup" ~/.claude/skills/nextjs-quality-setup
```

As pastas do Codex e do Antigravity mudaram entre versões. Se a skill não aparecer, confira a documentação do [Codex](https://developers.openai.com/codex/skills) e do [Antigravity](https://antigravity.google/docs/skills).

### claude.ai (web e app)

Compacte a pasta `skills/nextjs-quality-setup` em `.zip` e envie em **Configurações → Capabilities → Skills**. Scripts que rodam no seu terminal só funcionam em agentes com acesso ao seu computador (Claude Code, Codex, Antigravity).

Depois de instalar, abra uma sessão nova para o agente carregar a skill.

## Estrutura

```
skills/nextjs-quality-setup/
├── SKILL.md                 # fluxo e decisões
├── scripts/quality.mjs      # detect, install, files, verify
└── templates/               # as configs que vão para o projeto
```

## Testes

- **Unitários** (`tests/quality.test.mjs`): o `files` em projetos de exemplo (npm, pnpm, sem `src/`), a fusão com o `eslint.config.mjs` do `create-next-app`, conflitos e `--force`, scripts existentes preservados, `--legacy-vitest`, `--no-e2e`, `--ci` e idempotência.
- **Ponta a ponta** (`tests/e2e.sh`): `create-next-app` de verdade → `install` → `files` → `format` → `verify --e2e` com o Chromium do Playwright. Roda no CI a cada push.

## Decisões

| Ponto | Motivo |
| --- | --- |
| `eslint-config-prettier` em vez de `eslint-plugin-prettier` | Lint mais rápido e sem conflito; o Prettier formata, o ESLint só aponta problemas de código |
| Vitest com `resolve.tsconfigPaths` | O Vite resolve o alias `@/` direto do `tsconfig.json`, sem plugin extra |
| `@types/node@24` | Exigido pelo Vitest 5, como no guia oficial do Next. Projetos que precisam ficar no `@types/node@20` usam o Vitest 4 com `vite-tsconfig-paths` |
| Playwright contra `build` + `start` | Testa o que vai para produção, não o servidor de desenvolvimento |
| Husky 9 com `"prepare": "husky"` | Sintaxe atual; `husky install` é da versão antiga |
| `next typegen` antes do `tsc` | Gera os tipos de rota (`LayoutProps`, `PageProps`) sem precisar de build, então o `typecheck` funciona num projeto recém-criado |

## Skills relacionadas

- [`nextjs-trpc-setup`](https://github.com/claudiosoaresdev/nextjs-trpc-setup): próximo passo, instala tRPC, TanStack, Better Auth, Prisma, next-intl, nuqs e o resto da stack de app.
- [`turborepo-quality-setup`](https://github.com/claudiosoaresdev/turborepo-quality-setup): para monorepos Turborepo.

## Contribuindo

Veja [CONTRIBUTING.md](CONTRIBUTING.md). Mudanças ficam registradas no [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE) © Claudio Soares
