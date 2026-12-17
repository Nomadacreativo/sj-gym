import { defineConfig } from "vite"
import vue from "@vitejs/plugin-vue2"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  base: "./",
  plugins: [vue()],
  resolve: {
    extensions: [".mjs", ".js", ".ts", ".jsx", ".tsx", ".json", ".vue"],
    alias: {
      "@": path.resolve(root, "src"),
    },
  },
  server: {
    watch: {
      ignored: ["**/release/**", "**/dist/**"],
      usePolling: true,
      interval: 300,
    },
  },
  build: {
    outDir: "dist",
  },
})
