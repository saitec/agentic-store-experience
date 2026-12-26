/* Makes app.css safe inside any page, and small.
   Astryx ships in cascade layers, and an unlayered rule from the page around the store
   (Muse's space has some) beats every layered one. So, at build time:
     1. unwrap @layer, keeping the order reset, astryx-base, astryx-theme, then ours
     2. drop the :not(#\#) helpers, whose weight only made sense inside a layer
     3. drop every class rule whose class is not in app.js (348 KB in, about a tenth out) */
import postcss from "postcss";

const ORDER = ["reset", "astryx-base", "astryx-theme"];
export function flattenCss(css, js) {
  const root = postcss.parse(css);
  const buckets = new Map(ORDER.map((n) => [n, []]));
  const rest = [];
  const open = (node) => {
    if (node.type === "atrule" && node.name === "layer") {
      if (!node.nodes) return;
      const name = node.params.split(".")[0].trim();
      if (!buckets.has(name)) buckets.set(name, []);
      buckets.get(name).push(...node.nodes);
    } else rest.push(node);
  };
  [...root.nodes].forEach(open);
  const out = postcss.root();
  for (const nodes of [...buckets.values(), rest]) nodes.forEach((n) => out.append(n.clone()));
  /* a @layer nested in something else: unwrap where it stands */
  out.walkAtRules("layer", (a) => { if (a.nodes) a.replaceWith(a.nodes); else a.remove(); });
  const used = new Map();
  const has = (c) => { if (!used.has(c)) used.set(c, js.includes(c)); return used.get(c); };
  out.walkRules((r) => {
    if (r.parent?.type === "atrule" && /keyframes$/.test(r.parent.name)) return;
    const keep = r.selectors.map((s) => s.replace(/:not\(#\\#\)/g, "")).filter((s) => {
      const classes = [...s.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((m) => m[1]);
      return classes.every((c) => has(c) || c.split("--").length > 1 && has(c.split("--")[0]) || c.startsWith("sa"));
    });
    if (keep.length) r.selectors = keep; else r.remove();
  });
  for (let n = 1; n;) { n = 0; out.walkAtRules((a) => { if (a.nodes && !a.nodes.length) { a.remove(); n++; } }); }
  out.walkComments((c) => c.remove());
  return out.toString();
}

export const flatten = () => ({
  name: "saitec-flatten-css", apply: "build", enforce: "post",
  generateBundle(_, bundle) {
    const js = Object.values(bundle).filter((f) => f.type === "chunk").map((f) => f.code).join("");
    for (const f of Object.values(bundle)) if (f.type === "asset" && f.fileName.endsWith(".css")) f.source = flattenCss(String(f.source), js);
  },
});
