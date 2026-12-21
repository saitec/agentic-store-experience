import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import { readFileSync, writeFileSync } from "node:fs";
// @ts-expect-error plain JS helper shared with tools/check.mjs
import { writeStamp } from "../tools/stamp.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

/* app.css ships with no @layer. Muse's space is a host page with its own CSS,
   and any plain (unlayered) host rule, like `button { color: inherit }`, beats
   every rule inside a layer, however specific. On 21 Dec that left text pale or
   invisible in Muse. Unwrapped in file order (properties, theme, base,
   components, utilities, then the kit), the old layer order still holds for
   equal specificity, and our classes beat a host's element rules.
   tools/readable.mjs checks it inside a dark host. */
const unlayer = {
  name: "saitec-unlayer",
  apply: "build" as const,
  writeBundle() {
    const file = `${root}app.css`;
    const css = postcss.parse(readFileSync(file, "utf8"));
    css.walkAtRules("layer", (at) => { if (at.nodes) at.replaceWith(at.nodes); else at.remove(); });
    writeFileSync(file, css.toString());
  },
};

/* Builds the engine into the repo root as app.js + app.css, the same two files
   Muse's sync and the artifact have always shipped. data/ is read at runtime. */
export default defineConfig({
  plugins: [react(), tailwindcss(), unlayer, { name: "saitec-stamp", apply: "build", closeBundle: () => writeStamp(root) }],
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
