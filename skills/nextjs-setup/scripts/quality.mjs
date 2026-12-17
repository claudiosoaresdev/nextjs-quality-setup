#!/usr/bin/env node
// Aplica e verifica a stack de qualidade num projeto Next.js. Sem dependências.
//
// Uso (na raiz do projeto): node quality.mjs <comando> [opções]
//   detect                      gerenciador, Next, src/, git, configs existentes (JSON)
//   install [--dry-run]         instala as dependências com o gerenciador do projeto
//   files [--force] [--ci]      cria as configs, scripts, hooks e .gitignore
//   verify [--e2e]              roda lint, format:check, typecheck, test, build e testa os hooks
// Opções: --no-e2e (sem Playwright), --legacy-vitest (Vitest 4 para quem fica no @types/node 20)
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.cwd();
const TEMPLATES = join(dirname(fileURLToPath(import.meta.url)), "..", "templates");
const args = process.argv.slice(2);
const command = args[0];
const flag = (f) => args.includes(f);
const opts = { force: flag("--force"), ci: flag("--ci"), e2e: !flag("--no-e2e"), legacy: flag("--legacy-vitest"), dry: flag("--dry-run"), runE2e: flag("--e2e") };

const die = (msg, code = 1) => {
  console.error(`quality: ${msg}`);
  process.exit(code);
};
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const exists = (p) => existsSync(join(ROOT, p));

// ------------------------------------------------------------------- detecção
const PMS = {
  npm: { add: ["npm", "i", "-D"], exec: "npx", execNoInstall: "npx --no --", run: "npm run" },
  pnpm: { add: ["pnpm", "add", "-D"], exec: "pnpm exec", execNoInstall: "pnpm exec", run: "pnpm" },
  yarn: { add: ["yarn", "add", "-D"], exec: "yarn", execNoInstall: "yarn", run: "yarn" },
  bun: { add: ["bun", "add", "-d"], exec: "bunx", execNoInstall: "bunx", run: "bun run" },
};

function detect() {
  if (!exists("package.json")) die("package.json não encontrado. Rode na raiz do projeto (ou crie com create-next-app).", 2);
  const pkg = JSON.parse(read("package.json"));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const fromField = (pkg.packageManager ?? "").split("@")[0];
  const pm = PMS[fromField] ? fromField
    : exists("pnpm-lock.yaml") ? "pnpm"
    : exists("yarn.lock") ? "yarn"
    : exists("bun.lock") || exists("bun.lockb") ? "bun"
    : "npm";
  const git = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: ROOT }).status === 0;
  const configs = readdirSync(ROOT).filter((f) =>
    /^(eslint\.config\.|\.eslintrc|\.prettierrc|prettier\.config\.|commitlint\.config\.|lint-staged\.config\.|vitest\.config\.|playwright\.config\.|jest\.config\.)/.test(f),
  );
  const typesNode = (deps["@types/node"] ?? "").replace(/[^\d.]/g, "");
  return {
    pm,
    next: deps.next ?? null,
    hasSrc: exists("src"),
    typescript: Boolean(deps.typescript) || exists("tsconfig.json"),
    git,
    configs,
    husky: exists(".husky"),
    jest: Boolean(deps.jest) || configs.some((c) => c.startsWith("jest.config")),
    typesNodeMajor: typesNode ? Number(typesNode.split(".")[0]) : null,
    hasUtilsCn: exists("src/lib/utils.ts") && /export function cn|export \{ cn \}|export const cn/.test(read("src/lib/utils.ts")),
    nodeVersion: process.versions.node,
  };
}

function requireNext(d) {
  if (!d.next) die("o package.json não tem next. Crie o projeto com create-next-app antes (ver SKILL.md).", 2);
}

// -------------------------------------------------------------------- install
function depsFor(d) {
  const pkg = JSON.parse(read("package.json"));
  const all = { ...pkg.dependencies, ...pkg.devDependencies };
  const groups = [
    ["lint e formatação", ["prettier", "eslint-config-prettier", ...(all.eslint ? [] : ["eslint"]), ...(all["eslint-config-next"] ? [] : [`eslint-config-next@${(d.next ?? "latest").replace(/^[\^~]/, "")}`])]],
    ["hooks e commits", ["husky", "lint-staged", "@commitlint/cli", "@commitlint/config-conventional"]],
    ["testes unitários", opts.legacy
      ? ["vitest@^4", "@vitest/coverage-v8@^4", "vite-tsconfig-paths", "@vitejs/plugin-react", "jsdom", "@testing-library/react", "@testing-library/dom", "@testing-library/jest-dom"]
      : ["vitest", "@vitest/coverage-v8", "@vitejs/plugin-react", "jsdom", "@testing-library/react", "@testing-library/dom", "@testing-library/jest-dom", "@types/node@24"]],
  ];
  if (opts.e2e) groups.push(["testes e2e", ["@playwright/test"]]);
  return groups;
}

function cmdInstall() {
  const d = detect();
  requireNext(d);
  if (d.jest) console.log("AVISO: o projeto usa Jest. A skill não troca de runner sem pedido: confirme com o usuário antes de instalar o Vitest.");
  const pm = PMS[d.pm];
  for (const [label, list] of depsFor(d)) {
    const cmd = [...pm.add, ...list];
    console.log(`# ${label}\n${cmd.join(" ")}`);
    if (!opts.dry) {
      const r = spawnSync(cmd[0], cmd.slice(1), { cwd: ROOT, stdio: "inherit" });
      if (r.status !== 0) die(`falhou: ${cmd.join(" ")}`);
    }
  }
  if (opts.e2e) console.log(`\nBrowsers do Playwright (download grande, pergunte antes): ${pm.exec} playwright install --with-deps chromium`);
}

// ---------------------------------------------------------------------- files
function render(name, d) {
  const pm = PMS[d.pm];
  let text = readFileSync(join(TEMPLATES, name), "utf8");
  const testGlobs = d.hasSrc ? '"src/**/*.{test,spec}.{ts,tsx}"' : '"{app,components,lib}/**/*.{test,spec}.{ts,tsx}"';
  const covGlobs = d.hasSrc ? '"src/**"' : '"app/**", "components/**", "lib/**"';
  text = text
    .replaceAll("__TEST_INCLUDE__", testGlobs)
    .replaceAll("__COVERAGE_INCLUDE__", covGlobs)
    .replaceAll("__RUN__", pm.run)
    .replaceAll("__EXEC_NO_INSTALL__", pm.execNoInstall)
    .replaceAll("__EXEC__", pm.exec);
  if (name === "vitest.config.mts" && opts.legacy) {
    text = text
      .replace('import { defineConfig } from "vitest/config";', 'import tsconfigPaths from "vite-tsconfig-paths";\nimport { defineConfig } from "vitest/config";')
      .replace("  plugins: [react()],\n  resolve: { tsconfigPaths: true },\n", "  plugins: [tsconfigPaths(), react()],\n");
  }
  return text;
}

// eslint.config.mjs do create-next-app: só acrescenta o eslint-config-prettier e os ignores.
function mergeEslint(current, template) {
  if (current === template || current.includes("eslint-config-prettier")) return { text: current, changed: false };
  if (!current.includes("...nextTs,") || !current.includes('from "eslint-config-next/typescript"')) return null;
  let text = current
    .replace(/(import nextTs from "eslint-config-next\/typescript";\n)/, '$1import prettier from "eslint-config-prettier/flat";\n')
    .replace(/(\.\.\.nextTs,\n)/, "$1  prettier,\n");
  for (const ig of ["coverage/**", "playwright-report/**", "test-results/**"]) {
    if (!text.includes(`"${ig}"`)) text = text.replace(/(\n(\s*)"next-env\.d\.ts",)/, `\n$2"${ig}",$1`);
  }
  return { text, changed: true };
}

function ciWorkflow(d) {
  const setup = d.pm === "pnpm"
    ? "      - uses: pnpm/action-setup@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 24\n          cache: pnpm\n      - run: pnpm install --frozen-lockfile\n"
    : d.pm === "bun"
      ? "      - uses: oven-sh/setup-bun@v2\n      - run: bun install --frozen-lockfile\n"
      : d.pm === "yarn"
        ? "      - uses: actions/setup-node@v4\n        with:\n          node-version: 24\n          cache: yarn\n      - run: yarn install --frozen-lockfile\n"
        : "      - uses: actions/setup-node@v4\n        with:\n          node-version: 24\n          cache: npm\n      - run: npm ci\n";
  const run = PMS[d.pm].run;
  return `name: CI

on:
  push:
    branches: [main, develop]
  pull_request:

jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
${setup}      - run: ${run} lint
      - run: ${run} format:check
      - run: ${run} typecheck
      - run: ${run} test
      - run: ${run} build
`;
}

function cmdFiles() {
  const d = detect();
  requireNext(d);
  if (!d.git) die("sem repositório git: rode git init antes (o Husky precisa de .git).", 2);

  const plan = []; // { path, text, mode }
  const add = (path, text, mode) => plan.push({ path, text, mode });
  for (const f of [".prettierrc.json", ".prettierignore", "lint-staged.config.mjs", "commitlint.config.mjs", "vitest.config.mts", "vitest.setup.ts"]) add(f, render(f, d));
  add(".husky/pre-commit", render(".husky/pre-commit", d), 0o755);
  add(".husky/commit-msg", render(".husky/commit-msg", d), 0o755);
  if (opts.e2e) {
    add("playwright.config.ts", render("playwright.config.ts", d));
    add("e2e/home.spec.ts", render("e2e/home.spec.ts", d));
  }
  if (d.hasUtilsCn && !exists("src/lib/utils.test.ts")) add("src/lib/utils.test.ts", render("utils.test.ts", d));
  if (opts.ci) add(".github/workflows/ci.yml", ciWorkflow(d));

  const eslintTemplate = render("eslint.config.mjs", d);
  const eslintFile = d.configs.find((c) => c.startsWith("eslint.config."));
  const conflicts = [];
  if (!eslintFile) add("eslint.config.mjs", eslintTemplate);
  else {
    const merged = mergeEslint(read(eslintFile), eslintTemplate);
    if (!merged) conflicts.push(`${eslintFile} (formato desconhecido: acrescente eslint-config-prettier/flat por último à mão)`);
    else if (merged.changed) add(eslintFile, merged.text);
  }
  if (d.configs.some((c) => c.startsWith(".eslintrc"))) conflicts.push(".eslintrc* (config antiga; migre para flat config antes)");

  const writes = [];
  for (const item of plan) {
    if (exists(item.path) && read(item.path) !== item.text && item.path !== eslintFile) {
      if (opts.force) writes.push(item);
      else conflicts.push(item.path);
    } else if (!exists(item.path) || item.path === eslintFile) writes.push(item);
  }
  if (conflicts.length && !opts.force) {
    console.error("Arquivos já existem com conteúdo diferente. Nada foi gravado:");
    for (const c of conflicts) console.error(`  ! ${c}`);
    console.error("Mostre a diferença ao usuário (o modelo está em templates/) e rode de novo com --force se ele aprovar.");
    process.exit(2);
  }

  for (const { path, text, mode } of writes) {
    mkdirSync(dirname(join(ROOT, path)), { recursive: true });
    writeFileSync(join(ROOT, path), text);
    if (mode) chmodSync(join(ROOT, path), mode);
    console.log(`gravado ${path}`);
  }

  // scripts do package.json: acrescenta sem trocar os que já existem
  const pkgText = read("package.json");
  const pkg = JSON.parse(pkgText);
  const run = PMS[d.pm].run;
  const wanted = {
    lint: "eslint",
    "lint:fix": "eslint --fix",
    format: "prettier --write .",
    "format:check": "prettier --check .",
    typecheck: "next typegen && tsc --noEmit",
    test: "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    ...(opts.e2e ? { "test:e2e": "playwright test" } : {}),
    prepare: "husky",
  };
  pkg.scripts ??= {};
  const kept = [];
  for (const [k, v] of Object.entries(wanted)) {
    if (!(k in pkg.scripts)) pkg.scripts[k] = v;
    else if (pkg.scripts[k] !== v) kept.push(`${k} ("${pkg.scripts[k]}")`);
  }
  writeFileSync(join(ROOT, "package.json"), JSON.stringify(pkg, null, pkgText.match(/^(\s+)"/m)?.[1].length ?? 2) + "\n");
  console.log(`scripts: ${Object.keys(wanted).join(", ")}${kept.length ? ` (mantidos como estavam: ${kept.join(", ")})` : ""}`);

  // .gitignore
  const ignore = ["/coverage", "/playwright-report", "/test-results", "/blob-report", "/playwright/.cache"];
  const current = exists(".gitignore") ? read(".gitignore") : "";
  const missing = ignore.filter((l) => !current.split("\n").includes(l));
  if (missing.length) writeFileSync(join(ROOT, ".gitignore"), `${current.replace(/\s*$/, "\n")}\n# testes\n${missing.join("\n")}\n`);

  // ativa os hooks (core.hooksPath = .husky/_)
  const h = spawnSync(PMS[d.pm].exec.split(" ")[0], [...PMS[d.pm].exec.split(" ").slice(1), "husky"], { cwd: ROOT, encoding: "utf8" });
  if (h.status !== 0) die(`não consegui ativar o husky (instale as dependências antes): ${h.stderr || h.stdout}`);
  console.log(`hooks ativos: ${execFileSync("git", ["config", "core.hooksPath"], { cwd: ROOT, encoding: "utf8" }).trim()}`);
  console.log(`\nPróximo: ${run} format (formata o projeto uma vez) e node <skill>/scripts/quality.mjs verify`);
}

// --------------------------------------------------------------------- verify
function cmdVerify() {
  const d = detect();
  const pm = PMS[d.pm];
  const pkg = JSON.parse(read("package.json"));
  const results = [];
  const run = (label, cmd) => {
    const r = spawnSync("sh", ["-c", cmd], { cwd: ROOT, encoding: "utf8", env: { ...process.env, CI: process.env.CI ?? "" } });
    const ok = r.status === 0;
    results.push({ label, ok, out: ok ? "" : `${r.stdout}\n${r.stderr}`.trim().split("\n").slice(-15).join("\n") });
  };
  for (const s of ["lint", "format:check", "typecheck", "test", "build"]) {
    if (pkg.scripts?.[s]) run(s, `${pm.run} ${s}`);
    else results.push({ label: s, ok: false, out: "script não existe no package.json" });
  }
  if (opts.runE2e) run("test:e2e", `${pm.run} test:e2e`);

  // hooks: commit-msg tem de rejeitar mensagem fora do padrão (não cria commit)
  const hooksPath = spawnSync("git", ["config", "core.hooksPath"], { cwd: ROOT, encoding: "utf8" }).stdout.trim();
  results.push({ label: "husky ativo", ok: hooksPath === ".husky/_", out: `core.hooksPath = "${hooksPath}"` });
  const bad = spawnSync("git", ["-c", "user.name=verify", "-c", "user.email=verify@example.com", "commit", "--allow-empty", "-m", "Mensagem errada."], { cwd: ROOT, encoding: "utf8" });
  const rejected = bad.status !== 0;
  if (!rejected) spawnSync("git", ["reset", "--soft", "HEAD~1"], { cwd: ROOT });
  results.push({ label: "commitlint rejeita mensagem fora do padrão", ok: rejected, out: rejected ? "" : "o commit passou: o hook commit-msg não está rodando" });

  for (const r of results) console.log(`${r.ok ? "OK  " : "FAIL"} ${r.label}${r.ok ? "" : `\n${r.out.replace(/^/gm, "     ")}`}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(failed ? `\n${failed} verificação(ões) falharam.` : "\nTudo certo.");
  process.exit(failed ? 1 : 0);
}

const commands = { detect: () => console.log(JSON.stringify(detect(), null, 2)), install: cmdInstall, files: cmdFiles, verify: cmdVerify };
if (!commands[command]) {
  console.error(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 10).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(command ? 2 : 0);
}
commands[command]();
