# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [2.0.0] - 2026-12-17

### Added

- `scripts/init.sh`: cria um projeto Next.js limpo (remove os exemplos do `create-next-app`, sem Tailwind), instala a stack de qualidade, verifica tudo e faz o primeiro commit. Recusa pasta não vazia.
- `templates/clean/`: layout e home mínimos para o projeto novo.
- Teste ponta a ponta do `init.sh` em `tests/e2e.sh`, junto do caminho de projeto existente.

### Changed

- Skill renomeada de `nextjs-quality-setup` para `nextjs-setup`. O repositório também foi renomeado; o GitHub redireciona a URL antiga.
- README e CONTRIBUTING reescritos no mesmo formato da `nestjs-setup`.

### Removed

- Manifests `.claude-plugin/plugin.json` e `marketplace.json`: a skill é instalada por symlink ou pelo CLI `skills`, como descrito no README.
- Referência à instalação como plugin do Claude Code.

## [1.1.0] - 2026-12-13

### Added

- Testes unitários e teste ponta a ponta com `create-next-app` e Playwright no CI.
- `scripts/quality.mjs`: `detect`, `install`, `files` (com fusão no `eslint.config.mjs` do `create-next-app`, conflitos com saída 2, `--force`, `--ci`, `--legacy-vitest`, `--no-e2e`) e `verify` (inclui e2e e prova do commitlint).

### Changed

- `SKILL.md` mais curto: as configs saíram do texto para `templates/`.

### Fixed

- `typecheck` agora é `next typegen && tsc --noEmit`: funciona num projeto recém-criado, antes de qualquer build.

## [1.0.1] - 2026-12-13

### Fixed

- Vitest resolve o alias `@/` com `resolve.tsconfigPaths` do Vite, sem o plugin `vite-tsconfig-paths` (redundante no Vite atual). O plugin fica só como fallback para o Vitest 4.
- Aviso de que o `create-next-app` recente já vem com ESLint 10.

## [1.0.0] - 2026-12-13

### Added

- Skill separada da antiga `claudiosoaresdev-nextjs-trpc-setup` (uso pessoal), que juntava qualidade e stack de app.
- Criação do projeto com `create-next-app` quando não existe.
- ESLint com a flat config do `eslint-config-next` e `eslint-config-prettier`.
- Prettier, Husky 9, lint-staged e commitlint com conventional commits.
- Vitest com jsdom, Testing Library e `vite-tsconfig-paths`; Playwright contra o build de produção.
- Scripts padronizados, validação final e CI opcional.
- Manifests de plugin e marketplace do Claude Code (`.claude-plugin/`).
- README com instalação no Claude Code, Codex, Antigravity e claude.ai.
- Validação automática da skill no GitHub Actions.

[Unreleased]: https://github.com/claudiosoaresdev/nextjs-setup/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/claudiosoaresdev/nextjs-setup/compare/v1.1.0...v2.0.0
[1.1.0]: https://github.com/claudiosoaresdev/nextjs-setup/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/claudiosoaresdev/nextjs-setup/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/claudiosoaresdev/nextjs-setup/releases/tag/v1.0.0
