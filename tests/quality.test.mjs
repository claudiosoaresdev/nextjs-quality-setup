import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const SCRIPT = new URL("../skills/nextjs-quality-setup/scripts/quality.mjs", import.meta.url).pathname;

const CNA_ESLINT = `import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
`;

// Binários falsos: "husky" só configura o core.hooksPath, sem rede.
function fakeBin() {
  const dir = mkdtempSync(join(tmpdir(), "bin-"));
  const husky = '#!/bin/sh\nfor a in "$@"; do [ "$a" = husky ] && exec git config core.hooksPath .husky/_; done\nexit 0\n';
  for (const name of ["npx", "pnpm", "yarn", "bunx"]) writeFileSync(join(dir, name), husky, { mode: 0o755 });
  return dir;
}

function project({ files = {}, pkg = {}, git = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "nq-"));
  const all = {
    "package.json": JSON.stringify({ name: "app", scripts: { dev: "next dev", lint: "eslint" }, dependencies: { next: "16.5.1" }, devDependencies: { typescript: "^5", "@types/node": "^20" }, ...pkg }, null, 2),
    "tsconfig.json": "{}",
    "eslint.config.mjs": CNA_ESLINT,
    "src/app/page.tsx": "export default function Page() { return null }\n",
    ".gitignore": "/node_modules\n",
    ...files,
  };
  for (const [name, content] of Object.entries(all)) {
    if (content === null) continue;
    mkdirSync(join(dir, name, ".."), { recursive: true });
    writeFileSync(join(dir, name), content);
  }
  if (git) spawnSync("git", ["init", "-q", dir]);
  return dir;
}

const bin = fakeBin();
const q = (dir, ...a) => spawnSync("node", [SCRIPT, ...a], { cwd: dir, encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
const read = (dir, f) => readFileSync(join(dir, f), "utf8");

test("detect: npm, src/, typescript e @types/node", () => {
  const d = JSON.parse(q(project(), "detect").stdout);
  assert.equal(d.pm, "npm");
  assert.equal(d.hasSrc, true);
  assert.equal(d.typesNodeMajor, 20);
  assert.deepEqual(d.configs, ["eslint.config.mjs"]);
});

test("files: grava as configs, ativa o husky e acrescenta o eslint-config-prettier", () => {
  const dir = project();
  const r = q(dir, "files");
  assert.equal(r.status, 0, r.stderr);
  for (const f of [".prettierrc.json", ".prettierignore", "lint-staged.config.mjs", "commitlint.config.mjs", "vitest.config.mts", "vitest.setup.ts", "playwright.config.ts", "e2e/home.spec.ts"]) {
    assert.ok(existsSync(join(dir, f)), `falta ${f}`);
  }
  const eslint = read(dir, "eslint.config.mjs");
  assert.match(eslint, /import prettier from "eslint-config-prettier\/flat";/);
  assert.match(eslint, /\.\.\.nextTs,\n {2}prettier,/);
  assert.match(eslint, /"coverage\/\*\*"/);
  assert.equal(read(dir, ".husky/commit-msg").trim(), 'npx --no -- commitlint --edit "$1"');
  assert.ok(statSync(join(dir, ".husky/pre-commit")).mode & 0o100, "hook executável");
  const pkg = JSON.parse(read(dir, "package.json"));
  assert.equal(pkg.scripts.prepare, "husky");
  assert.equal(pkg.scripts["format:check"], "prettier --check .");
  assert.equal(pkg.scripts.dev, "next dev", "scripts existentes ficam");
  assert.match(read(dir, ".gitignore"), /\/playwright-report/);
  assert.equal(spawnSync("git", ["config", "core.hooksPath"], { cwd: dir, encoding: "utf8" }).stdout.trim(), ".husky/_");
  assert.match(read(dir, "vitest.config.mts"), /resolve: \{ tsconfigPaths: true \}/);
});

test("files: rodar de novo não muda nada", () => {
  const dir = project();
  q(dir, "files");
  const before = read(dir, "eslint.config.mjs") + read(dir, "package.json") + read(dir, ".gitignore");
  assert.equal(q(dir, "files").status, 0);
  assert.equal(read(dir, "eslint.config.mjs") + read(dir, "package.json") + read(dir, ".gitignore"), before);
});

test("files: config existente diferente sai com 2 sem gravar; --force sobrescreve", () => {
  const dir = project({ files: { ".prettierrc.json": '{ "semi": false }\n' } });
  const r = q(dir, "files");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /\.prettierrc\.json/);
  assert.ok(!existsSync(join(dir, "vitest.config.mts")), "nada pode ter sido gravado");
  assert.equal(q(dir, "files", "--force").status, 0);
  assert.match(read(dir, ".prettierrc.json"), /"semi": true/);
});

test("files: script existente com outro valor é mantido e avisado", () => {
  const dir = project({ pkg: { scripts: { test: "jest" } } });
  const r = q(dir, "files");
  assert.match(r.stdout, /mantidos como estavam: test \("jest"\)/);
  assert.equal(JSON.parse(read(dir, "package.json")).scripts.test, "jest");
});

test("pnpm e projeto sem src/: comandos e globs certos", () => {
  const dir = project({ files: { "pnpm-lock.yaml": "", "src/app/page.tsx": null, "app/page.tsx": "export default 1\n" } });
  assert.equal(q(dir, "files").status, 0);
  assert.match(read(dir, "playwright.config.ts"), /pnpm build && pnpm start/);
  assert.equal(read(dir, ".husky/pre-commit").trim(), "pnpm exec lint-staged");
  assert.match(read(dir, "vitest.config.mts"), /\{app,components,lib\}\/\*\*/);
});

test("--legacy-vitest usa vite-tsconfig-paths e --no-e2e pula o Playwright", () => {
  const dir = project();
  assert.equal(q(dir, "files", "--legacy-vitest", "--no-e2e").status, 0);
  assert.match(read(dir, "vitest.config.mts"), /plugins: \[tsconfigPaths\(\), react\(\)\]/);
  assert.ok(!existsSync(join(dir, "playwright.config.ts")));
  assert.ok(!("test:e2e" in JSON.parse(read(dir, "package.json")).scripts));
});

test("--ci cria o workflow com o gerenciador do projeto", () => {
  const dir = project();
  assert.equal(q(dir, "files", "--ci").status, 0);
  const ci = read(dir, ".github/workflows/ci.yml");
  assert.match(ci, /npm ci/);
  assert.match(ci, /npm run typecheck/);
});

test("recusa: sem git, sem next e eslint em formato desconhecido", () => {
  assert.equal(q(project({ git: false }), "files").status, 2);
  assert.equal(q(project({ pkg: { dependencies: {} } }), "files").status, 2);
  const odd = project({ files: { "eslint.config.mjs": "export default [];\n" } });
  const r = q(odd, "files");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /formato desconhecido/);
});

test("install --dry-run lista os comandos sem instalar", () => {
  const r = q(project({ files: { "pnpm-lock.yaml": "" } }), "install", "--dry-run");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /pnpm add -D prettier eslint-config-prettier/);
  assert.match(r.stdout, /pnpm add -D vitest @vitest\/coverage-v8/);
  assert.match(r.stdout, /pnpm add -D @playwright\/test/);
});
