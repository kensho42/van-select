import { copyFile } from "node:fs/promises";
import { resolve } from "node:path";
import dts from "vite-plugin-dts";
import { defineConfig } from "vitest/config";

function copyReadmeToDist() {
  return {
    name: "copy-readme-to-dist",
    async writeBundle(options: { dir?: string }) {
      await copyFile(
        resolve("README.md"),
        resolve(options.dir ?? "dist", "README.md"),
      );
    },
  };
}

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
  plugins: [dts({ include: ["src"] }), copyReadmeToDist()],
});
