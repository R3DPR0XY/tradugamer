import { defineConfig } from "vite";

export default defineConfig({
  clearScreen: false,
  build: {
    assetsInlineLimit: 0, // a CSP não aceita fontes embutidas
    rollupOptions: { input: ["index.html", "quick.html"] },
  },
  server: { port: 1420, strictPort: true, watch: { ignored: ["**/src-tauri/**"] } },
});
