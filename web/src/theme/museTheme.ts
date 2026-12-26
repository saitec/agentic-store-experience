/* Muse on Astryx: the neutral theme, made big and bold.
   One blue, near-white page, black display type, full-pill buttons, 28 px cards.
   After a change: npm run theme (writes muse.css and museTheme.js beside this file). */
import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const colorModes = ["light"] as const;

export const museTheme = defineTheme({
  name: "muse",
  extends: neutralTheme,
  typography: { scale: { base: 17, ratio: 1.25 } },
  tokens: {
    "--color-accent": ["#0064E0", "#0064E0"],
    "--color-on-accent": ["#FFFFFF", "#FFFFFF"],
    "--color-background-body": ["#FCFCFC", "#FCFCFC"],
    "--color-background-surface": ["#FFFFFF", "#FFFFFF"],
    "--color-text-primary": ["#0A1317", "#0A1317"],
    "--color-text-secondary": ["#4E5B63", "#4E5B63"],
    "--size-element-sm": "44px",
    "--size-element-md": "52px",
    "--size-element-lg": "64px",
    "--radius-element": "999px",
    "--radius-container": "28px",
  },
  components: {
    button: {
      base: { borderRadius: "999px", fontWeight: "600" },
      "size:sm": { paddingInline: "20px", fontSize: "17px" },
      "size:md": { paddingInline: "24px", fontSize: "18px" },
      "size:lg": { paddingInline: "32px", fontSize: "20px" },
    },
  },
});
