import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    alias: { "server-only": new URL("./tests/stubs/empty.ts", import.meta.url).pathname },
  },
});
