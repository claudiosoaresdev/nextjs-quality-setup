# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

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

[Unreleased]: https://github.com/claudiosoaresdev/nextjs-quality-setup/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/claudiosoaresdev/nextjs-quality-setup/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/claudiosoaresdev/nextjs-quality-setup/releases/tag/v1.0.0
