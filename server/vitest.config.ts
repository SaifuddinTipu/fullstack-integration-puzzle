import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    testTimeout: 30000,
    hookTimeout: 30000,
    // Run test files sequentially — they share a single Docker MongoDB instance
    fileParallelism: false
  }
});
