import dts from "vite-plugin-dts";
import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: "index",
    },
    rollupOptions: {
      external: ["vanjs-core"],
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.names.includes("styles.css")) {
            return "styles.css";
          }

          return "assets/[name]-[hash][extname]";
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "tests/setup.ts",
  },
  plugins: [dts({ include: ["src"] })],
});
