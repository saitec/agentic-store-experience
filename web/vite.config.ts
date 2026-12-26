import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { tonette } from "tonette/vite";
import { fileURLToPath } from "node:url";
// @ts-expect-error plain JS
import { flatten } from "./build/flatten-css.mjs";
// @ts-expect-error plain JS helper shared with tools/check.mjs
import { writeStamp } from "../tools/stamp.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

/* Builds the engine into the repo root as app.js + app.css, the two files Muse's sync
   ships. data/ and images/ are read at runtime, so a new day never needs a build. */
export default defineConfig({
  plugins: [react(), tonette(), flatten(), { name: "saitec-stamp", apply: "build", closeBundle: () => writeStamp(root) }],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: "..",
    emptyOutDir: false,
    copyPublicDir: false,
    cssCodeSplit: false,
    /* fonts and parcels ride inside the two files */
    assetsInlineLimit: 200_000,
    lib: { entry: "src/main.tsx", formats: ["iife"], name: "Saitec", fileName: () => "app.js", cssFileName: "app" },
  },
});
