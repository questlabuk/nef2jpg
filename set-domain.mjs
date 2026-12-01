// Fills in your site address wherever the files say __SITE__ (canonical URLs, Open Graph, structured data, sitemap, robots.txt).
// Runs automatically on Netlify builds using Netlify's URL variable (your custom domain once you add one).
// Manual use: node set-domain.mjs https://your-site.netlify.app
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const url = (process.argv[2] || process.env.URL || "").replace(/\/+$/, "");
if (!/^https?:\/\/[^/]+$/.test(url)) {
  console.warn("set-domain: no site address given, leaving __SITE__ placeholders in place.");
  process.exit(0);
}
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk("public").filter((f) => /\.(html|xml|txt)$/.test(f))) {
  const s = readFileSync(f, "utf8");
  if (s.includes("__SITE__")) { writeFileSync(f, s.replaceAll("__SITE__", url)); console.log("set-domain:", f, "→", url); }
}
