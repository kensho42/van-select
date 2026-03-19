import dts from "vite-plugin-dts";
import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: "index",
      cssFileName: "styles",
    },
    rollupOptions: {
      external: ["vanjs-core"],
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "tests/setup.ts",
  },
  plugins: [dts({ include: ["src"] })],
});
