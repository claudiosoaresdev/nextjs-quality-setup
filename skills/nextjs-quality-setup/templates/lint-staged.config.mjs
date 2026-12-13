/** @type {import('lint-staged').Configuration} */
const config = {
  "*.{js,jsx,ts,tsx,mjs,mts,cjs,cts}": ["eslint --fix", "prettier --write"],
  "*.{json,md,mdx,css,yml,yaml}": ["prettier --write"],
};

export default config;
