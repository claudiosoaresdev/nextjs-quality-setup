import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: [__TEST_INCLUDE__],
    exclude: ["node_modules", ".next", "coverage", "e2e/**"],
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      include: [__COVERAGE_INCLUDE__],
      reporter: ["text", "html"],
    },
  },
});
