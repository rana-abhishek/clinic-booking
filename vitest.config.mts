import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/server-only-stub.ts", import.meta.url)),
    },
  },
  // Integration files share one database (CI), so files must not run in parallel.
  test: { fileParallelism: false, environment: "node", include: ["tests/**/*.test.ts"], testTimeout: 60_000, hookTimeout: 120_000 },
});
