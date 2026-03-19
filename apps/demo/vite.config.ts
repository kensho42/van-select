import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vite";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  resolve: {
    alias: {
      "van-select": fileURLToPath(
        new URL("../../packages/van-select/src/index.ts", import.meta.url),
      ),
    },
  },
  server: {
    port: 4173,
  },
});
