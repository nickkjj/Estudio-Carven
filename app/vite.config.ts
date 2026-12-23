import { defineConfig } from "vite";
export default defineConfig({
  server: { fs: { strict: true, allow: [process.cwd()] } },
  build: { outDir: "dist" },
});
