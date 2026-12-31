import { defineConfig } from "vite";

export default defineConfig({
  server: { host: "0.0.0.0", port: 5173, allowedHosts: true },
  preview: { host: "0.0.0.0", port: 4173, allowedHosts: true },
  build: {
    target: "es2022",
    outDir: "dist",
    rollupOptions: {
      input: {
        home: "index.html",
        turning: "turning/index.html",
        year2027: "2027/index.html",
      },
    },
  },
});
