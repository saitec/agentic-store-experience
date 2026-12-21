import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
// @ts-expect-error plain JS helper shared with tools/check.mjs
import { writeStamp } from "../tools/stamp.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

/* Builds the engine into the repo root as app.js + app.css, the same two files
   Muse's sync and the artifact have always shipped. data/ is read at runtime. */
export default defineConfig({
  plugins: [react(), tailwindcss(), { name: "saitec-stamp", apply: "build", closeBundle: () => writeStamp(root) }],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: "..",
    emptyOutDir: false,
    copyPublicDir: false,
    cssCodeSplit: false,
    /* the hand-lettered font rides inside app.css, so the engine stays two files */
    assetsInlineLimit: 200_000,
    lib: { entry: "src/main.tsx", formats: ["iife"], name: "Saitec", fileName: () => "app.js", cssFileName: "app" },
  },
});
